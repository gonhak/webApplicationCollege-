using Cars.API.Dtos;
using Cars.Domain;
using Cars.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Cars.API.Controllers;

[Authorize]
public class CarPhotosController(DataContext context, IWebHostEnvironment environment) : BaseApiController
{
    private const long MaxFileBytes = 5 * 1024 * 1024;
    private static readonly Dictionary<string, string> Extensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ["image/jpeg"] = ".jpg",
        ["image/png"] = ".png",
        ["image/webp"] = ".webp"
    };

    [HttpPost("/api/cars/{carId:guid}/photos")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(MaxFileBytes + 64 * 1024)]
    public async Task<ActionResult<PhotoDto>> Upload(Guid carId, IFormFile? file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { message = "Wybierz plik zdjęcia." });
        if (file.Length > MaxFileBytes) return BadRequest(new { message = "Maksymalny rozmiar zdjęcia to 5 MB." });
        if (file.Length < 12) return BadRequest(new { message = "Plik nie jest poprawnym zdjęciem." });
        if (!Extensions.TryGetValue(file.ContentType, out var extension))
            return BadRequest(new { message = "Dozwolone formaty to JPEG, PNG i WebP." });
        var header = new byte[12];
        await using (var input = file.OpenReadStream())
            await input.ReadExactlyAsync(header.AsMemory(0, (int)Math.Min(file.Length, header.Length)), ct);
        var validSignature = file.ContentType switch
        {
            "image/jpeg" => header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF,
            "image/png" => header.AsSpan(0, 8).SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }),
            "image/webp" => header.AsSpan(0, 4).SequenceEqual("RIFF"u8) && header.AsSpan(8, 4).SequenceEqual("WEBP"u8),
            _ => false
        };
        if (!validSignature) return BadRequest(new { message = "Zawartość pliku nie odpowiada deklarowanemu formatowi obrazu." });
        var car = await context.Cars.Include(x => x.Photos).FirstOrDefaultAsync(x => x.Id == carId, ct);
        if (car is null) return NotFound(new { message = "Nie znaleziono samochodu." });

        var id = Guid.NewGuid();
        var fileName = id + extension;
        var folder = Path.Combine(environment.WebRootPath ?? Path.Combine(environment.ContentRootPath, "wwwroot"), "uploads", "cars");
        Directory.CreateDirectory(folder);
        var path = Path.Combine(folder, fileName);
        await using (var stream = System.IO.File.Create(path)) await file.CopyToAsync(stream, ct);
        var photo = new CarPhoto
        {
            Id = id,
            CarId = carId,
            Car = car,
            FileName = Path.GetFileName(file.FileName),
            ContentType = file.ContentType,
            SizeBytes = file.Length,
            Url = $"/uploads/cars/{fileName}",
            IsMain = car.Photos.Count == 0,
            UploadedAtUtc = DateTime.UtcNow
        };
        await context.CarPhotos.AddAsync(photo, ct);
        await context.SaveChangesAsync(ct);
        var dto = new PhotoDto(photo.Id, photo.Url, photo.FileName, photo.SizeBytes, photo.IsMain, photo.UploadedAtUtc);
        return Created(photo.Url, dto);
    }

    [HttpDelete("/api/cars/{carId:guid}/photos/{photoId:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid carId, Guid photoId, CancellationToken ct)
    {
        var photo = await context.CarPhotos.FirstOrDefaultAsync(x => x.CarId == carId && x.Id == photoId, ct);
        if (photo is null) return NotFound();
        var path = Path.Combine(environment.WebRootPath ?? Path.Combine(environment.ContentRootPath, "wwwroot"), "uploads", "cars", Path.GetFileName(photo.Url));
        context.CarPhotos.Remove(photo);
        await context.SaveChangesAsync(ct);
        if (System.IO.File.Exists(path)) System.IO.File.Delete(path);
        return NoContent();
    }
}
