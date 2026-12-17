using Cars.Application.Cars.DTOs;
using Cars.Application.Common;
using Cars.Domain;
using Cars.Infrastructure;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Cars.Application.Cars;

public class GetCarsList
{
    public class Query : IRequest<PagedResult<Car>>
    {
        public CarQueryParams Params { get; init; } = new();
    }

    public class Handler : IRequestHandler<Query, PagedResult<Car>>
    {
        private readonly DataContext _context;

        public Handler(DataContext context)
        {
            _context = context;
        }

        public async Task<PagedResult<Car>> Handle(Query request, CancellationToken cancellationToken)
        {
            var parameters = request.Params;
            var pageSize = parameters.PageSize < 1 ? 10 : parameters.PageSize;
            IQueryable<Car> query = _context.Cars.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(parameters.Search))
            {
                var search = parameters.Search.Trim().ToLower();
                query = query.Where(car => car.Brand.ToLower().Contains(search)
                    || car.Model.ToLower().Contains(search));
            }

            if (parameters.FuelType.HasValue)
            {
                query = query.Where(car => (int)car.FuelType == parameters.FuelType.Value);
            }

            if (parameters.BodyType.HasValue)
            {
                query = query.Where(car => (int)car.BodyType == parameters.BodyType.Value);
            }

            foreach (var featureId in parameters.FeatureIds.Distinct())
            {
                query = query.Where(car => car.Equipment.Any(item => item.Id == featureId));
            }

            var totalCount = await query.CountAsync(cancellationToken);
            var pageNumber = Math.Max(parameters.PageNumber, 1);
            var descending = string.Equals(parameters.SortDirection, "desc", StringComparison.OrdinalIgnoreCase);
            var sortBy = parameters.SortBy.Trim().ToLowerInvariant();

            IOrderedQueryable<Car> orderedQuery = sortBy switch
            {
                "model" => descending ? query.OrderByDescending(car => car.Model) : query.OrderBy(car => car.Model),
                "productiondate" => descending ? query.OrderByDescending(car => car.ProductionDate) : query.OrderBy(car => car.ProductionDate),
                "averagefuelconsumption" => descending
                    ? query.OrderByDescending(car => car.AverageFuelConsumption)
                    : query.OrderBy(car => car.AverageFuelConsumption),
                _ => descending ? query.OrderByDescending(car => car.Brand) : query.OrderBy(car => car.Brand),
            };

            var skip = (long)(pageNumber - 1) * pageSize;
            var items = skip > int.MaxValue
                ? new List<Car>()
                : await orderedQuery
                    .ThenBy(car => car.Id)
                    .Skip((int)skip)
                    .Take(pageSize)
                    .Include(car => car.Equipment)
                    .Include(car => car.Photos)
                    .AsSplitQuery()
                    .ToListAsync(cancellationToken);

            return new PagedResult<Car>
            {
                Items = items,
                PageNumber = pageNumber,
                PageSize = pageSize,
                TotalCount = totalCount,
            };
        }
    }
}
