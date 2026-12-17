import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import CarForm from '../components/CarForm';
import type { CarFormValues } from '../models/CarFormValues';
import { createCar } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';

export default function CreateCarPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: (values: CarFormValues) => createCar(values),
    onSuccess: async (car) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.carsPrefix }),
        queryClient.invalidateQueries({ queryKey: queryKeys.car(car.id) }),
      ]);
      navigate(`/cars/${car.id}`);
    },
  });

  return (
    <section className="content-section form-page">
      <p className="eyebrow">Nowy wpis</p>
      <h1>Dodaj samochód</h1>
      <p className="section-intro">Uzupełnij specyfikację i wybierz wyposażenie auta.</p>
      <CarForm
        submitLabel="Dodaj samochód"
        onSubmit={async (values) => createMutation.mutate(values)}
        isSubmitting={createMutation.isPending}
        submitError={createMutation.error?.message}
      />
    </section>
  );
}
