import type { NewCar } from './Car';

export interface CarFormValues extends NewCar {
  equipmentIds: string[];
}

export const emptyCarFormValues: CarFormValues = {
  brand: '',
  model: '',
  doorsNumber: 5,
  luggageCapacity: 0,
  engineCapacity: 0,
  fuelType: 0,
  productionDate: '',
  averageFuelConsumption: 0,
  bodyType: 0,
  equipmentIds: [],
};
