import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import CarPhotoUpload from '../components/CarPhotoUpload';
import { getBodyLabel, getFuelLabel } from '../models/Car';
import { deleteCarPhoto, getCarById, getCarPhotoUrl } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';
import { useCarUiStore } from '../store/useCarUiStore';
import { useAuthStore } from '../store/useAuthStore';

export default function CarDetailsPage() {
  const { id } = useParams();
  const carId = id ?? '';
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const favoriteCarIdsByUser = useCarUiStore((state) => state.favoriteCarIdsByUser);
  const toggleFavorite = useCarUiStore((state) => state.toggleFavorite);
  const favoriteCarIds = user ? favoriteCarIdsByUser[user.id] ?? [] : [];

  const carQuery = useQuery({
    queryKey: queryKeys.car(carId),
    queryFn: ({ signal }) => getCarById(carId, signal),
    enabled: Boolean(id),
  });
  const deletePhotoMutation = useMutation({
    mutationFn: (photoId: string) => deleteCarPhoto(carId, photoId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.car(carId) });
    },
  });

  if (!id) {
    return (
      <section className="content-section">
        <p className="alert alert-danger">Brak identyfikatora samochodu.</p>
        <Link className="text-link" to="/cars">Wróć do listy</Link>
      </section>
    );
  }
  if (carQuery.isPending) return <div className="notice" role="status">Ładowanie szczegółów…</div>;
  if (carQuery.isError) {
    return (
      <section className="content-section">
        <p className="alert alert-danger" role="alert">{carQuery.error.message}</p>
        <Link className="text-link" to="/cars">Wróć do listy</Link>
      </section>
    );
  }
  if (!carQuery.data) {
    return (
      <section className="content-section">
        <div className="empty-state">
          <h1>Nie znaleziono samochodu</h1>
          <p>Samochód o podanym identyfikatorze nie istnieje.</p>
          <Link className="button button-primary" to="/cars">Wróć do listy</Link>
        </div>
      </section>
    );
  }

  const car = carQuery.data;
  const isFavorite = favoriteCarIds.includes(car.id);
  const isAdmin = user?.roles.includes('Admin') ?? false;
  const mainPhoto = car.photos.find((photo) => photo.isMain) ?? car.photos[0];

  function handleDeletePhoto(photoId: string) {
    if (!window.confirm('Czy na pewno chcesz usunąć to zdjęcie?')) return;
    deletePhotoMutation.mutate(photoId);
  }

  return (
    <section className="content-section">
      <Link className="back-link" to="/cars">← Wszystkie samochody</Link>
      <div className="detail-hero">
        <div>
          <p className="eyebrow">{car.productionDate.slice(0, 4)} · {getBodyLabel(car.bodyType)}</p>
          <h1>{car.brand} {car.model}</h1>
          <p className="section-intro">Dane techniczne samochodu w Twojej kolekcji.</p>
        </div>
        <div className="detail-actions">
          {user && (
            <button
              className={`favorite-button${isFavorite ? ' active-favorite' : ''}`}
              type="button"
              aria-pressed={isFavorite}
              onClick={() => toggleFavorite(user.id, car.id)}
            >
              {isFavorite ? 'Usuń z ulubionych ★' : 'Dodaj do ulubionych ☆'}
            </button>
          )}
          <Link className="button button-primary btn btn-primary" to={`/cars/${car.id}/edit`}>Edytuj dane</Link>
        </div>
      </div>

      {deletePhotoMutation.isError && (
        <p className="alert alert-danger" role="alert">{deletePhotoMutation.error.message}</p>
      )}

      {mainPhoto ? (
        <div className="car-main-photo mb-4">
          <img
            className="img-fluid rounded shadow-sm"
            src={getCarPhotoUrl(mainPhoto.url)}
            alt={`Główne zdjęcie: ${car.brand} ${car.model}`}
          />
        </div>
      ) : (
        <div className="empty-photo mb-4" role="img" aria-label="Brak zdjęcia samochodu">
          Brak zdjęcia samochodu
        </div>
      )}

      <div className="detail-panel card mb-4">
        <div className="card-body">
          <h2>Specyfikacja</h2>
          <dl className="detail-grid">
            <div><dt>Marka</dt><dd>{car.brand}</dd></div>
            <div><dt>Model</dt><dd>{car.model}</dd></div>
            <div><dt>Liczba drzwi</dt><dd>{car.doorsNumber}</dd></div>
            <div><dt>Pojemność bagażnika</dt><dd>{car.luggageCapacity} l</dd></div>
            <div><dt>Pojemność silnika</dt><dd>{car.engineCapacity} cm³</dd></div>
            <div><dt>Rodzaj paliwa</dt><dd>{getFuelLabel(car.fuelType)}</dd></div>
            <div><dt>Data produkcji</dt><dd>{car.productionDate.slice(0, 10)}</dd></div>
            <div><dt>Średnie spalanie</dt><dd>{car.averageFuelConsumption} l/100 km</dd></div>
            <div><dt>Typ nadwozia</dt><dd>{getBodyLabel(car.bodyType)}</dd></div>
          </dl>
        </div>
      </div>

      <div className="detail-panel card mb-4">
        <div className="card-body">
          <h2>Wyposażenie</h2>
          {car.equipment.length === 0 ? (
            <p className="mb-0">Brak przypisanego wyposażenia.</p>
          ) : (
            <div className="d-flex flex-wrap gap-2">
              {car.equipment.map((item) => (
                <span className="badge text-bg-secondary" key={item.id}>{item.name}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="detail-panel card mb-4">
        <div className="card-body">
          <h2>Galeria zdjęć</h2>
          {car.photos.length === 0 ? (
            <p className="mb-0">Brak zdjęć samochodu.</p>
          ) : (
            <div className="row g-3">
              {car.photos.map((photo) => (
                <div className="col-6 col-md-4 col-lg-3" key={photo.id}>
                  <div className="card h-100 photo-card">
                    <a href={getCarPhotoUrl(photo.url)} target="_blank" rel="noreferrer">
                      <img
                        className="card-img-top gallery-photo"
                        src={getCarPhotoUrl(photo.url)}
                        alt={`Zdjęcie ${car.brand} ${car.model}`}
                      />
                    </a>
                    <div className="card-body p-2">
                      {photo.isMain && <span className="badge text-bg-primary mb-2">Główne</span>}
                      {isAdmin && (
                        <button
                          className="btn btn-sm btn-danger w-100"
                          type="button"
                          disabled={deletePhotoMutation.isPending}
                          onClick={() => handleDeletePhoto(photo.id)}
                        >
                          Usuń zdjęcie
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <CarPhotoUpload carId={car.id} />
      <div className="d-flex gap-2 mt-4">
        <Link className="button button-primary btn btn-primary" to={`/cars/${car.id}/edit`}>Edytuj</Link>
        <Link className="button button-quiet btn btn-secondary" to="/cars">Wróć do listy</Link>
      </div>
    </section>
  );
}
