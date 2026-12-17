import type { CarQuery } from '../models/CarQuery';

export const queryKeys = {
  carsPrefix: ['cars'] as const,
  cars: (query: CarQuery) => ['cars', query] as const,
  car: (id: string) => ['car', id] as const,
  equipment: ['equipment'] as const,
};
