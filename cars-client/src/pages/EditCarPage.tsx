import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router';
import CarForm from '../components/CarForm';
import { emptyCarFormValues, type CarFormValues } from '../models/CarFormValues';
import { getCarById, updateCar } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';

export default function EditCarPage() {
  const { id } = useParams();
  const carId = id ?? '';
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const carQuery = useQuery({
    queryKey: queryKeys.car(carId),
    queryFn: ({ signal }) => getCarById(carId, signal),
    enabled: Boolean(id),
  });
  const updateMutation = useMutation({
    mutationFn: (values: CarFormValues) => updateCar(carId, values),
    onSuccess: async (car) => {
      queryClient.setQueryData(queryKeys.car(carId), car);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.carsPrefix }),
        queryClient.invalidateQueries({ queryKey: queryKeys.car(carId) }),
      ]);
      navigate(`/cars/${carId}`);
    },
  });
  const initialValues = useMemo<CarFormValues>(() => {
    if (!carQuery.data) return emptyCarFormValues;
    const car = carQuery.data;
    return {
      brand: car.brand,
      model: car.model,
      doorsNumber: car.doorsNumber,
      luggageCapacity: car.luggageCapacity,
      engineCapacity: car.engineCapacity,
      fuelType: car.fuelType,
      productionDate: car.productionDate.slice(0, 10),
      averageFuelConsumption: car.averageFuelConsumption,
      bodyType: car.bodyType,
      equipmentIds: car.equipment.map((item) => item.id),
    };
  }, [carQuery.data]);

  if (!id) {
    return (
      <section className="content-section">
        <p className="alert alert-danger">Brak identyfikatora samochodu.</p>
        <Link className="text-link" to="/cars">Wróć do listy</Link>
      </section>
    );
  }
  if (carQuery.isPending) return <div className="notice">Ładowanie samochodu…</div>;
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
          <Link className="button button-primary" to="/cars">Wróć do listy</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="content-section form-page">
      <p className="eyebrow">Edycja danych</p>
      <h1>{carQuery.data.brand} {carQuery.data.model}</h1>
      <p className="section-intro">Zmień dane auta i przypisane wyposażenie.</p>
      <CarForm
        key={carQuery.data.id}
        initialValues={initialValues}
        submitLabel="Zapisz zmiany"
        onSubmit={async (values) => updateMutation.mutate(values)}
        isSubmitting={updateMutation.isPending}
        submitError={updateMutation.error?.message}
        cancelTo={`/cars/${carId}`}
      />
    </section>
  );
}
