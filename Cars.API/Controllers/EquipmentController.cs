using Cars.API.Dtos;
using Cars.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Cars.API.Controllers;

[Authorize]
public class EquipmentController(DataContext context) : BaseApiController
{
    [HttpGet("/api/equipment")]
    public async Task<ActionResult<IReadOnlyList<EquipmentDto>>> GetEquipment(CancellationToken ct) =>
        Ok(await context.Equipment.AsNoTracking().OrderBy(x => x.Name)
            .Select(x => new EquipmentDto(x.Id, x.Name)).ToListAsync(ct));

    [HttpPut("/api/cars/{carId:guid}/equipment")]
    public async Task<IActionResult> ReplaceCarEquipment(Guid carId, ReplaceEquipmentRequest request, CancellationToken ct)
    {
        var car = await context.Cars.Include(x => x.Equipment).FirstOrDefaultAsync(x => x.Id == carId, ct);
        if (car is null) return NotFound(new { message = "Nie znaleziono samochodu." });
        if (request.EquipmentIds.Distinct().Count() != request.EquipmentIds.Count)
            return BadRequest(new { message = "Lista zawiera powtórzone identyfikatory." });
        var equipment = await context.Equipment.Where(x => request.EquipmentIds.Contains(x.Id)).ToListAsync(ct);
        if (equipment.Count != request.EquipmentIds.Distinct().Count())
            return BadRequest(new { message = "Co najmniej jeden identyfikator wyposażenia jest nieprawidłowy." });
        car.Equipment.Clear();
        foreach (var item in equipment) car.Equipment.Add(item);
        await context.SaveChangesAsync(ct);
        return NoContent();
    }
}

public sealed class ReplaceEquipmentRequest
{
    public List<Guid> EquipmentIds { get; set; } = [];
}
