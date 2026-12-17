import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import CarCard from '../components/CarCard';
import type { Car } from '../models/Car';
import type { CarQuery } from '../models/CarQuery';
import { deleteCar, getCars, getEquipment } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';
import { useCarUiStore } from '../store/useCarUiStore';
import { useAuthStore } from '../store/useAuthStore';

const sortFields = ['brand', 'model', 'productionDate', 'averageFuelConsumption'];
const pageSizes = [5, 10, 20];

function setOrDelete(params: URLSearchParams, key: string, value: string) {
  if (value) params.set(key, value);
  else params.delete(key);
}

function readPageNumber(value: string | null): number {
  const parsed = Number(value ?? 1);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

function readPageSize(value: string | null): number {
  const parsed = Number(value ?? 10);
  return pageSizes.includes(parsed) ? parsed : 10;
}

export default function CarsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query: CarQuery = {
    search: searchParams.get('search') ?? '',
    fuelType: searchParams.get('fuelType') ?? '',
    bodyType: searchParams.get('bodyType') ?? '',
    featureIds: searchParams.getAll('featureIds'),
    sortBy: sortFields.includes(searchParams.get('sortBy') ?? '')
      ? searchParams.get('sortBy')!
      : 'brand',
    sortDirection: searchParams.get('sortDirection') === 'desc' ? 'desc' : 'asc',
    pageNumber: readPageNumber(searchParams.get('pageNumber')),
    pageSize: readPageSize(searchParams.get('pageSize')),
  };

  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const showFavoritesOnly = useCarUiStore((state) => state.showFavoritesOnly);
  const setShowFavoritesOnly = useCarUiStore((state) => state.setShowFavoritesOnly);
  const favoriteCarIdsByUser = useCarUiStore((state) => state.favoriteCarIdsByUser);
  const removeFavorite = useCarUiStore((state) => state.removeFavorite);
  const favoriteCarIds = user ? favoriteCarIdsByUser[user.id] ?? [] : [];

  const carsQuery = useQuery({
    queryKey: queryKeys.cars(query),
    queryFn: ({ signal }) => getCars(query, signal),
    placeholderData: keepPreviousData,
  });
  const equipmentQuery = useQuery({
    queryKey: queryKeys.equipment,
    queryFn: ({ signal }) => getEquipment(signal),
  });
  const deleteMutation = useMutation({
    mutationFn: deleteCar,
    onSuccess: async (_result, deletedId) => {
      if (user) removeFavorite(user.id, deletedId);
      await queryClient.invalidateQueries({ queryKey: queryKeys.carsPrefix });
    },
  });

  function updateQueryParams(changes: Partial<CarQuery>) {
    const updated = { ...query, ...changes };
    const next = new URLSearchParams(searchParams);

    setOrDelete(next, 'search', updated.search.trim());
    setOrDelete(next, 'fuelType', updated.fuelType);
    setOrDelete(next, 'bodyType', updated.bodyType);
    next.set('sortBy', updated.sortBy);
    next.set('sortDirection', updated.sortDirection);
    next.set('pageNumber', String(updated.pageNumber));
    next.set('pageSize', String(updated.pageSize));
    next.delete('featureIds');
    for (const featureId of updated.featureIds) next.append('featureIds', featureId);

    setSearchParams(next);
  }

  function handleDelete(car: Car) {
    if (!window.confirm(`Czy na pewno chcesz usunąć samochód ${car.brand} ${car.model}?`)) return;
    deleteMutation.mutate(car.id);
  }

  function toggleFeatureFilter(featureId: string) {
    const selected = query.featureIds.includes(featureId);
    const featureIds = selected
      ? query.featureIds.filter((id) => id !== featureId)
      : [...query.featureIds, featureId];
    updateQueryParams({ featureIds, pageNumber: 1 });
  }

  const data = carsQuery.data;
  const cars = data?.items ?? [];
  const totalPages = Math.max(data?.totalPages ?? 0, 1);
  const visibleCars = showFavoritesOnly
    ? cars.filter((car) => favoriteCarIds.includes(car.id))
    : cars;
  const errorMessage = carsQuery.error?.message ?? deleteMutation.error?.message;

  return (
    <section className="content-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Kolekcja</p>
          <h1>Samochody</h1>
          <p className="section-intro">Przeglądaj auta, filtruj wyniki i zapisuj ulubione.</p>
        </div>
        <Link className="button button-primary btn btn-primary" to="/cars/new">+ Dodaj samochód</Link>
      </div>

      {errorMessage && <p className="alert alert-danger" role="alert">{errorMessage}</p>}
      {equipmentQuery.isError && (
        <p className="alert alert-danger" role="alert">{equipmentQuery.error.message}</p>
      )}

      <div className="card p-3 mb-3">
        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label" htmlFor="car-search">Szukaj</label>
            <input
              id="car-search"
              className="form-control"
              type="search"
              placeholder="Marka lub model"
              value={query.search}
              onChange={(event) => updateQueryParams({ search: event.target.value, pageNumber: 1 })}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label" htmlFor="fuel-filter">Paliwo</label>
            <select
              id="fuel-filter"
              className="form-select"
              value={query.fuelType}
              onChange={(event) => updateQueryParams({ fuelType: event.target.value, pageNumber: 1 })}
            >
              <option value="">Wszystkie</option>
              <option value="0">Benzyna</option>
              <option value="1">Diesel</option>
              <option value="2">Hybryda</option>
              <option value="3">Elektryczny</option>
              <option value="4">LPG</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label" htmlFor="body-filter">Nadwozie</label>
            <select
              id="body-filter"
              className="form-select"
              value={query.bodyType}
              onChange={(event) => updateQueryParams({ bodyType: event.target.value, pageNumber: 1 })}
            >
              <option value="">Wszystkie</option>
              <option value="0">Hatchback</option>
              <option value="1">Sedan</option>
              <option value="2">Kombi</option>
              <option value="3">SUV</option>
              <option value="4">Roadster</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label" htmlFor="sort-field">Sortuj po</label>
            <select
              id="sort-field"
              className="form-select"
              value={query.sortBy}
              onChange={(event) => updateQueryParams({ sortBy: event.target.value, pageNumber: 1 })}
            >
              <option value="brand">Marka</option>
              <option value="model">Model</option>
              <option value="productionDate">Data produkcji</option>
              <option value="averageFuelConsumption">Spalanie</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label" htmlFor="sort-direction">Kierunek</label>
            <select
              id="sort-direction"
              className="form-select"
              value={query.sortDirection}
              onChange={(event) => updateQueryParams({ sortDirection: event.target.value, pageNumber: 1 })}
            >
              <option value="asc">Rosnąco</option>
              <option value="desc">Malejąco</option>
            </select>
          </div>
        </div>

        <fieldset className="mt-3">
          <legend className="form-label">Wyposażenie</legend>
          {equipmentQuery.isPending ? (
            <p className="mb-0 text-muted">Ładowanie listy wyposażenia…</p>
          ) : (
            <div className="d-flex flex-wrap gap-3">
              {equipmentQuery.data?.map((item) => (
                <label className="form-check" key={item.id}>
                  <input
                    className="form-check-input"
                    type="checkbox"
                    checked={query.featureIds.includes(item.id)}
                    onChange={() => toggleFeatureFilter(item.id)}
                  />
                  <span className="form-check-label">{item.name}</span>
                </label>
              ))}
            </div>
          )}
        </fieldset>

        <label className="form-check mt-3">
          <input
            className="form-check-input"
            type="checkbox"
            checked={showFavoritesOnly}
            onChange={(event) => setShowFavoritesOnly(event.target.checked)}
          />
          <span className="form-check-label">Tylko ulubione na tej stronie</span>
        </label>
      </div>

      {carsQuery.isPending ? (
        <div className="notice" role="status">Ładowanie samochodów…</div>
      ) : (
        <>
          {carsQuery.isFetching && <p className="text-muted" role="status">Odświeżanie wyników…</p>}
          <div className="d-flex justify-content-between align-items-center mb-3 gap-3">
            <p className="mb-0">Wyników: {data?.totalCount ?? 0}</p>
            <label className="d-flex align-items-center gap-2">
              <span>Na stronie:</span>
              <select
                className="form-select"
                aria-label="Liczba samochodów na stronie"
                value={query.pageSize}
                onChange={(event) => updateQueryParams({ pageSize: Number(event.target.value), pageNumber: 1 })}
              >
                {pageSizes.map((size) => <option key={size} value={size}>{size}</option>)}
              </select>
            </label>
          </div>

          {visibleCars.length === 0 ? (
            <div className="empty-state">
              <h2>{data?.totalCount ? 'Brak ulubionych samochodów na tej stronie' : 'Brak pasujących samochodów'}</h2>
              <p>Zmień kryteria wyszukiwania lub przejdź do innej strony.</p>
            </div>
          ) : (
            <div className="car-grid">
              {visibleCars.map((car, index) => (
                <CarCard
                  key={car.id}
                  car={car}
                  index={index}
                  deleting={deleteMutation.isPending && deleteMutation.variables === car.id}
                  onDelete={(item) => void handleDelete(item)}
                />
              ))}
            </div>
          )}

          <div className="d-flex justify-content-center align-items-center gap-3 mt-4">
            <button
              className="btn btn-outline-primary"
              type="button"
              disabled={!data?.hasPreviousPage || carsQuery.isPlaceholderData}
              onClick={() => updateQueryParams({ pageNumber: query.pageNumber - 1 })}
            >
              Poprzednia
            </button>
            <span>Strona {data?.pageNumber ?? query.pageNumber} z {totalPages}</span>
            <button
              className="btn btn-outline-primary"
              type="button"
              disabled={!data?.hasNextPage || carsQuery.isPlaceholderData}
              onClick={() => updateQueryParams({ pageNumber: query.pageNumber + 1 })}
            >
              Następna
            </button>
          </div>
        </>
      )}
    </section>
  );
}
