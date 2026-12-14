using Cars.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Cars.Infrastructure.Migrations;

public partial class AddCarPhotosAndEquipment : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Equipment",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "TEXT", nullable: false),
                Name = table.Column<string>(type: "TEXT", nullable: false)
            },
            constraints: table => table.PrimaryKey("PK_Equipment", x => x.Id));

        migrationBuilder.CreateTable(
            name: "CarPhotos",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "TEXT", nullable: false),
                CarId = table.Column<Guid>(type: "TEXT", nullable: false),
                Url = table.Column<string>(type: "TEXT", nullable: false),
                FileName = table.Column<string>(type: "TEXT", nullable: false),
                ContentType = table.Column<string>(type: "TEXT", nullable: false),
                SizeBytes = table.Column<long>(type: "INTEGER", nullable: false),
                IsMain = table.Column<bool>(type: "INTEGER", nullable: false),
                UploadedAtUtc = table.Column<DateTime>(type: "TEXT", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_CarPhotos", x => x.Id);
                table.ForeignKey("FK_CarPhotos_Cars_CarId", x => x.CarId, "Cars", "Id", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "CarEquipment",
            columns: table => new
            {
                CarsId = table.Column<Guid>(type: "TEXT", nullable: false),
                EquipmentId = table.Column<Guid>(type: "TEXT", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_CarEquipment", x => new { x.CarsId, x.EquipmentId });
                table.ForeignKey("FK_CarEquipment_Cars_CarsId", x => x.CarsId, "Cars", "Id", onDelete: ReferentialAction.Cascade);
                table.ForeignKey("FK_CarEquipment_Equipment_EquipmentId", x => x.EquipmentId, "Equipment", "Id", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex("IX_Equipment_Name", "Equipment", "Name", unique: true);
        migrationBuilder.CreateIndex("IX_CarPhotos_CarId", "CarPhotos", "CarId");
        migrationBuilder.CreateIndex("IX_CarEquipment_EquipmentId", "CarEquipment", "EquipmentId");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable("CarEquipment");
        migrationBuilder.DropTable("CarPhotos");
        migrationBuilder.DropTable("Equipment");
    }
}
