using Cars.Domain;

namespace Cars.API.Dtos;

public record PhotoDto(Guid Id, string Url, string FileName, long SizeBytes, bool IsMain, DateTime UploadedAtUtc);
public record EquipmentDto(Guid Id, string Name);
public record CarDto(Guid Id, string Brand, string Model, int DoorsNumber, int LuggageCapacity,
    int EngineCapacity, FuelType FuelType, DateTime ProductionDate, double AverageFuelConsumption,
    BodyType BodyType, IReadOnlyList<EquipmentDto> Equipment, IReadOnlyList<PhotoDto> Photos);

public static class CarDtoMapper
{
    public static CarDto ToDto(Car car) => new(
        car.Id, car.Brand, car.Model, car.DoorsNumber, car.LuggageCapacity, car.EngineCapacity,
        car.FuelType, car.ProductionDate, car.AverageFuelConsumption, car.BodyType,
        car.Equipment.OrderBy(item => item.Name).Select(item => new EquipmentDto(item.Id, item.Name)).ToList(),
        car.Photos.OrderByDescending(photo => photo.IsMain).ThenBy(photo => photo.UploadedAtUtc)
            .Select(photo => new PhotoDto(photo.Id, photo.Url, photo.FileName, photo.SizeBytes, photo.IsMain, photo.UploadedAtUtc)).ToList());
}
