using Cars.Application.Cars;
using Cars.Application.Cars.DTOs;
using Cars.Application.Common;
using Cars.Domain;
using Cars.API.Dtos;
using Microsoft.AspNetCore.Authorization;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace Cars.API.Controllers;

[Authorize]
public class CarsController : BaseApiController
{
    private readonly ISender _sender;

    public CarsController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<CarDto>>> GetCars(
        [FromQuery] CarQueryParams parameters,
        CancellationToken cancellationToken)
    {
        var result = await _sender.Send(new GetCarsList.Query { Params = parameters }, cancellationToken);
        return Ok(new PagedResult<CarDto>
        {
            Items = result.Items.Select(CarDtoMapper.ToDto).ToList(),
            PageNumber = result.PageNumber,
            PageSize = result.PageSize,
            TotalCount = result.TotalCount,
        });
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<CarDto>> GetCar(Guid id)
    {
        var car = await _sender.Send(new Details.Query { Id = id });
        if (car is null)
        {
            return NotFound();
        }

        return CarDtoMapper.ToDto(car);
    }

    [HttpPost]
    public async Task<ActionResult<CarDto>> CreateCar(Car car)
    {
        var result = await _sender.Send(new Create.Command { Car = car });
        return CreatedAtAction(nameof(GetCar), new { id = result.Id }, CarDtoMapper.ToDto(result));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateCar(Guid id, Car car)
    {
        var result = await _sender.Send(new Edit.Command { Id = id, Car = car });
        if (!result)
        {
            return NotFound();
        }

        return NoContent();
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteCar(Guid id)
    {
        var result = await _sender.Send(new Delete.Command { Id = id });
        if (!result)
        {
            return NotFound();
        }

        return NoContent();
    }
}
