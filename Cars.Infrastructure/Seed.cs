using Cars.Domain;
using Microsoft.EntityFrameworkCore;

namespace Cars.Infrastructure;

public static class Seed
{
    public static async Task SeedData(DataContext context)
    {
        var equipmentNames = new[] { "ABS", "ESP", "Klimatyzacja", "Tempomat", "Kamera cofania" };
        foreach (var name in equipmentNames)
        {
            if (!await context.Equipment.AnyAsync(item => item.Name == name))
                context.Equipment.Add(new Equipment { Name = name });
        }
        await context.SaveChangesAsync();
        var equipmentByName = (await context.Equipment.ToListAsync())
            .ToDictionary(item => item.Name, StringComparer.Ordinal);

        Car CreateSample(
            string brand,
            string model,
            int doors,
            int luggage,
            int engine,
            FuelType fuel,
            int year,
            int month,
            double consumption,
            BodyType body,
            string[] equipmentNames) => new()
            {
                Brand = brand,
                Model = model,
                DoorsNumber = doors,
                LuggageCapacity = luggage,
                EngineCapacity = engine,
                FuelType = fuel,
                ProductionDate = new DateTime(year, month, 1, 0, 0, 0, DateTimeKind.Utc),
                AverageFuelConsumption = consumption,
                BodyType = body,
                Equipment = equipmentNames.Select(name => equipmentByName[name]).ToList(),
            };

        var sampleCars = new[]
        {
            CreateSample("Mazda", "CX-60", 5, 570, 2488, FuelType.Hybrid, 2025, 6, 1.5, BodyType.SUV,
                ["ABS", "ESP", "Klimatyzacja", "Tempomat", "Kamera cofania"]),
            CreateSample("Renault", "Clio", 5, 391, 999, FuelType.Petrol, 2022, 4, 5.8, BodyType.Hatchback,
                ["ABS", "Klimatyzacja"]),
            CreateSample("Toyota", "Corolla", 4, 471, 1798, FuelType.Hybrid, 2024, 2, 4.7, BodyType.Sedan,
                ["ABS", "ESP", "Tempomat"]),
            CreateSample("Toyota", "RAV4", 5, 580, 2487, FuelType.Hybrid, 2023, 5, 5.6, BodyType.SUV,
                ["ABS", "ESP", "Klimatyzacja", "Tempomat", "Kamera cofania"]),
            CreateSample("Volkswagen", "Golf", 5, 380, 1968, FuelType.Diesel, 2021, 8, 4.9, BodyType.Hatchback,
                ["ABS", "ESP", "Klimatyzacja"]),
            CreateSample("Skoda", "Octavia", 5, 600, 1968, FuelType.Diesel, 2022, 3, 4.8, BodyType.Kombi,
                ["ABS", "ESP", "Tempomat", "Kamera cofania"]),
            CreateSample("Toyota", "Prius", 5, 284, 1987, FuelType.Hybrid, 2024, 9, 4.1, BodyType.Sedan,
                ["ABS", "ESP", "Tempomat"]),
            CreateSample("Hyundai", "Tucson", 5, 620, 1598, FuelType.Hybrid, 2023, 11, 6.3, BodyType.SUV,
                ["ABS", "ESP", "Klimatyzacja", "Kamera cofania"]),
            CreateSample("Dacia", "Duster", 5, 445, 1598, FuelType.LPG, 2020, 6, 8.2, BodyType.SUV,
                ["ABS", "ESP"]),
            CreateSample("Kia", "Ceed", 5, 395, 1482, FuelType.Petrol, 2022, 7, 6.1, BodyType.Hatchback,
                ["ABS", "Klimatyzacja", "Kamera cofania"]),
            CreateSample("BMW", "Seria 3", 4, 480, 1998, FuelType.Petrol, 2021, 5, 6.4, BodyType.Sedan,
                ["ABS", "ESP", "Tempomat"]),
            CreateSample("Mercedes-Benz", "Klasa C", 4, 455, 1993, FuelType.Diesel, 2023, 1, 5.1, BodyType.Sedan,
                ["ABS", "ESP", "Klimatyzacja", "Tempomat"]),
            CreateSample("Volvo", "V60", 5, 529, 1969, FuelType.Hybrid, 2022, 10, 2.1, BodyType.Kombi,
                ["ABS", "ESP", "Kamera cofania", "Tempomat"]),
            CreateSample("Ford", "Mustang", 2, 382, 5038, FuelType.Petrol, 2020, 3, 12.4, BodyType.Roadster,
                ["ABS", "ESP"]),
            CreateSample("Audi", "A4", 4, 460, 1968, FuelType.Diesel, 2024, 4, 5.0, BodyType.Sedan,
                ["ABS", "ESP", "Klimatyzacja", "Tempomat", "Kamera cofania"]),
            CreateSample("Nissan", "Qashqai", 5, 504, 1332, FuelType.Petrol, 2021, 11, 6.7, BodyType.SUV,
                ["ABS", "Klimatyzacja", "Tempomat"]),
            CreateSample("Peugeot", "308", 5, 412, 1499, FuelType.Diesel, 2023, 7, 4.6, BodyType.Hatchback,
                ["ABS", "ESP", "Klimatyzacja"]),
            CreateSample("Fiat", "500", 3, 185, 999, FuelType.Hybrid, 2021, 2, 5.0, BodyType.Hatchback,
                ["ABS", "Klimatyzacja"]),
            CreateSample("Porsche", "718 Boxster", 2, 275, 1988, FuelType.Petrol, 2022, 9, 8.9, BodyType.Roadster,
                ["ABS", "ESP", "Tempomat", "Kamera cofania"]),
            CreateSample("Subaru", "Outback", 5, 561, 2498, FuelType.Petrol, 2024, 5, 8.6, BodyType.Kombi,
                ["ABS", "ESP", "Klimatyzacja", "Kamera cofania", "Tempomat"]),
        };

        var existingCars = await context.Cars
            .Select(car => new { car.Brand, car.Model })
            .ToListAsync();
        var existingCarKeys = existingCars
            .Select(car => $"{car.Brand}|{car.Model}")
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        var carsToAdd = sampleCars
            .Where(car => !existingCarKeys.Contains($"{car.Brand}|{car.Model}"))
            .Take(Math.Max(0, 20 - existingCars.Count))
            .ToList();

        if (carsToAdd.Count == 0) return;

        await context.Cars.AddRangeAsync(carsToAdd);
        await context.SaveChangesAsync();
    }
}
