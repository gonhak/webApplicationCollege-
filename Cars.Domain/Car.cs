namespace Cars.Domain;

public enum FuelType
{
    Petrol,
    Diesel,
    Hybrid,
    Electric,
    LPG
}

public enum BodyType
{
    Hatchback,
    Sedan,
    Kombi,
    SUV,
    Roadster
}

public class Car
{
    public Guid Id { get; set; }
    public string Brand { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public int DoorsNumber { get; set; }
    public int LuggageCapacity { get; set; }
    public int EngineCapacity { get; set; }
    public FuelType FuelType { get; set; }
    public DateTime ProductionDate { get; set; }
    public double AverageFuelConsumption { get; set; }
    public BodyType BodyType { get; set; }
    public ICollection<CarPhoto> Photos { get; set; } = new List<CarPhoto>();
    public ICollection<Equipment> Equipment { get; set; } = new List<Equipment>();
}

public class CarPhoto
{
    public Guid Id { get; set; }
    public Guid CarId { get; set; }
    public Car Car { get; set; } = null!;
    public string Url { get; set; } = string.Empty;
    public string FileName { get; set; } = string.Empty;
    public string ContentType { get; set; } = string.Empty;
    public long SizeBytes { get; set; }
    public bool IsMain { get; set; }
    public DateTime UploadedAtUtc { get; set; }
}

public class Equipment
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public ICollection<Car> Cars { get; set; } = new List<Car>();
}
