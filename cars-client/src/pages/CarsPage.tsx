import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import CarCard from '../components/CarCard';
import type { Car } from '../models/Car';
import { deleteCar, getCars } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';
import { useCarUiStore } from '../store/useCarUiStore';
import { useAuthStore } from '../store/useAuthStore';

export default function CarsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const searchTerm = useCarUiStore((state) => state.searchTerm);
  const setSearchTerm = useCarUiStore((state) => state.setSearchTerm);
  const showFavoritesOnly = useCarUiStore((state) => state.showFavoritesOnly);
  const setShowFavoritesOnly = useCarUiStore((state) => state.setShowFavoritesOnly);
  const favoriteCarIdsByUser = useCarUiStore((state) => state.favoriteCarIdsByUser);
  const removeFavorite = useCarUiStore((state) => state.removeFavorite);
  const favoriteCarIds = user ? favoriteCarIdsByUser[user.id] ?? [] : [];

  const carsQuery = useQuery({
    queryKey: queryKeys.cars,
    queryFn: ({ signal }) => getCars(signal),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCar(id),
    onSuccess: async (_result, deletedId) => {
      if (user) removeFavorite(user.id, deletedId);
      await queryClient.invalidateQueries({ queryKey: queryKeys.cars });
    },
  });

  function handleDelete(car: Car) {
    if (!window.confirm(`Czy na pewno chcesz usunąć samochód ${car.brand} ${car.model}?`)) return;
    deleteMutation.mutate(car.id);
  }

  const cars = carsQuery.data ?? [];
  const normalizedSearch = searchTerm.trim().toLocaleLowerCase('pl');
  const visibleCars = cars.filter((car) => {
    const matchesSearch = `${car.brand} ${car.model}`.toLocaleLowerCase('pl').includes(normalizedSearch);
    const matchesFavorite = !showFavoritesOnly || favoriteCarIds.includes(car.id);
    return matchesSearch && matchesFavorite;
  });
  const errorMessage = carsQuery.error?.message ?? deleteMutation.error?.message;

  return (
    <section className="content-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Kolekcja</p>
          <h1>Samochody</h1>
          <p className="section-intro">Twoje auta i ich najważniejsze dane.</p>
        </div>
        <Link className="button button-primary btn btn-primary" to="/cars/new">+ Dodaj samochód</Link>
      </div>

      {errorMessage && <p className="alert alert-danger" role="alert">{errorMessage}</p>}

      {cars.length > 0 && (
        <div className="cars-toolbar">
          <label className="search-field">
            <span className="visually-hidden">Szukaj samochodu po marce lub modelu</span>
            <input
              className="form-control"
              type="search"
              placeholder="Szukaj po marce lub modelu…"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </label>
          <label className="favorite-filter">
            <input
              className="form-check-input"
              type="checkbox"
              checked={showFavoritesOnly}
              onChange={(event) => setShowFavoritesOnly(event.target.checked)}
            />
            Tylko ulubione
          </label>
        </div>
      )}

      {carsQuery.isPending ? (
        <div className="notice" role="status">Ładowanie samochodów…</div>
      ) : carsQuery.isError ? null : cars.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">◇</span>
          <h2>Tu jeszcze pusto</h2>
          <p>Dodaj pierwszy samochód do swojej kolekcji.</p>
          <Link className="button button-primary btn btn-primary" to="/cars/new">Dodaj samochód</Link>
        </div>
      ) : visibleCars.length === 0 ? (
        <div className="empty-state">
          <h2>Brak pasujących samochodów</h2>
          <p>Zmień wyszukiwanie lub wyłącz filtr ulubionych.</p>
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
    </section>
  );
}
