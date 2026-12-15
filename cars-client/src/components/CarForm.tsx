import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { bodyTypes, fuelTypes } from '../models/Car';
import { emptyCarFormValues, type CarFormValues } from '../models/CarFormValues';
import { getEquipment } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';

const maxProductionDate = new Date().toISOString().slice(0, 10);

interface CarFormProps {
  initialValues?: CarFormValues;
  submitLabel: string;
  onSubmit: (car: CarFormValues) => Promise<void>;
  cancelTo?: string;
  isSubmitting?: boolean;
  submitError?: string;
}

export default function CarForm({
  initialValues = emptyCarFormValues,
  submitLabel,
  onSubmit,
  cancelTo = '/cars',
  isSubmitting = false,
  submitError,
}: CarFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CarFormValues>({ defaultValues: initialValues });
  const equipmentQuery = useQuery({
    queryKey: queryKeys.equipment,
    queryFn: ({ signal }) => getEquipment(signal),
  });

  useEffect(() => {
    reset(initialValues);
  }, [initialValues, reset]);

  return (
    <form className="car-form" onSubmit={handleSubmit(onSubmit)} noValidate>
      {submitError && <p className="alert alert-danger form-error" role="alert">{submitError}</p>}
      {equipmentQuery.isError && (
        <p className="alert alert-danger" role="alert">{equipmentQuery.error.message}</p>
      )}

      <div className="form-grid">
        <label className="field">
          <span>Marka</span>
          <input
            className="form-control"
            maxLength={50}
            placeholder="np. Toyota"
            {...register('brand', {
              required: 'Marka jest wymagana.',
              maxLength: { value: 50, message: 'Marka może mieć maksymalnie 50 znaków.' },
            })}
          />
          {errors.brand && <span className="text-danger">{errors.brand.message}</span>}
        </label>

        <label className="field">
          <span>Model</span>
          <input
            className="form-control"
            maxLength={50}
            placeholder="np. Corolla"
            {...register('model', {
              required: 'Model jest wymagany.',
              maxLength: { value: 50, message: 'Model może mieć maksymalnie 50 znaków.' },
            })}
          />
          {errors.model && <span className="text-danger">{errors.model.message}</span>}
        </label>

        <label className="field">
          <span>Liczba drzwi</span>
          <input
            className="form-control"
            type="number"
            {...register('doorsNumber', {
              valueAsNumber: true,
              required: 'Podaj liczbę drzwi.',
              min: { value: 2, message: 'Samochód musi mieć co najmniej 2 drzwi.' },
              max: { value: 5, message: 'Samochód może mieć maksymalnie 5 drzwi.' },
            })}
          />
          {errors.doorsNumber && <span className="text-danger">{errors.doorsNumber.message}</span>}
        </label>

        <label className="field">
          <span>Pojemność bagażnika (l)</span>
          <input
            className="form-control"
            type="number"
            {...register('luggageCapacity', {
              valueAsNumber: true,
              required: 'Podaj pojemność bagażnika.',
              min: { value: 0, message: 'Pojemność nie może być ujemna.' },
            })}
          />
          {errors.luggageCapacity && <span className="text-danger">{errors.luggageCapacity.message}</span>}
        </label>

        <label className="field">
          <span>Pojemność silnika (cm³)</span>
          <input
            className="form-control"
            type="number"
            {...register('engineCapacity', {
              valueAsNumber: true,
              required: 'Podaj pojemność silnika.',
              min: { value: 1, message: 'Pojemność musi być większa od zera.' },
            })}
          />
          {errors.engineCapacity && <span className="text-danger">{errors.engineCapacity.message}</span>}
        </label>

        <label className="field">
          <span>Rodzaj paliwa</span>
          <select className="form-select" {...register('fuelType', { valueAsNumber: true })}>
            {fuelTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
        </label>

        <label className="field">
          <span>Data produkcji</span>
          <input
            className="form-control"
            type="date"
            max={maxProductionDate}
            {...register('productionDate', {
              required: 'Podaj datę produkcji.',
              validate: (value) => value <= maxProductionDate || 'Data produkcji nie może być z przyszłości.',
            })}
          />
          {errors.productionDate && <span className="text-danger">{errors.productionDate.message}</span>}
        </label>

        <label className="field">
          <span>Średnie spalanie (l/100 km)</span>
          <input
            className="form-control"
            type="number"
            step="0.1"
            {...register('averageFuelConsumption', {
              valueAsNumber: true,
              required: 'Podaj średnie spalanie.',
              min: { value: Number.EPSILON, message: 'Spalanie musi być większe od zera.' },
            })}
          />
          {errors.averageFuelConsumption && <span className="text-danger">{errors.averageFuelConsumption.message}</span>}
        </label>

        <label className="field">
          <span>Typ nadwozia</span>
          <select className="form-select" {...register('bodyType', { valueAsNumber: true })}>
            {bodyTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
        </label>
      </div>

      <fieldset className="equipment-picker mt-4">
        <legend className="form-label">Wyposażenie</legend>
        {equipmentQuery.isPending ? (
          <p className="text-secondary">Ładowanie wyposażenia…</p>
        ) : equipmentQuery.data?.length ? (
          <div className="row g-2">
            {equipmentQuery.data.map((item) => (
              <label className="col-12 col-sm-6 form-check" key={item.id}>
                <input className="form-check-input" type="checkbox" value={item.id} {...register('equipmentIds')} />
                <span className="form-check-label">{item.name}</span>
              </label>
            ))}
          </div>
        ) : (
          <p className="text-secondary">Brak dostępnych pozycji wyposażenia.</p>
        )}
      </fieldset>

      <div className="form-actions">
        <Link className="button button-quiet btn btn-secondary" to={cancelTo}>Anuluj</Link>
        <button className="button button-primary btn btn-primary" type="submit" disabled={isSubmitting || equipmentQuery.isPending}>
          {isSubmitting ? 'Zapisywanie…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
