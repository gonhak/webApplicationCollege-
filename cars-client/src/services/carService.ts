import axios from 'axios';
import type { Car } from '../models/Car';
import type { CarFormValues } from '../models/CarFormValues';
import type { CarQuery } from '../models/CarQuery';
import type { CarPhoto } from '../models/CarPhoto';
import type { Equipment } from '../models/Equipment';
import type { PagedResult } from '../models/PagedResult';
import { apiClient } from '../api/apiClient';

function createServiceError(error: unknown, message: string): Error {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      return new Error(`${message} Status HTTP: ${error.response.status}.`, { cause: error });
    }
    if (error.request) {
      return new Error(`${message} Brak odpowiedzi z serwera.`, { cause: error });
    }
    return new Error(`${message} ${error.message}`, { cause: error });
  }

  return new Error(message, { cause: error });
}

export async function getCars(query: CarQuery, signal?: AbortSignal): Promise<PagedResult<Car>> {
  try {
    const params = new URLSearchParams();
    params.set('pageNumber', String(query.pageNumber));
    params.set('pageSize', String(query.pageSize));

    if (query.search.trim()) params.set('search', query.search.trim());
    if (query.fuelType) params.set('fuelType', query.fuelType);
    if (query.bodyType) params.set('bodyType', query.bodyType);
    if (query.sortBy) params.set('sortBy', query.sortBy);
    if (query.sortDirection) params.set('sortDirection', query.sortDirection);
    for (const featureId of query.featureIds) params.append('featureIds', featureId);

    const response = await apiClient.get<PagedResult<Car>>(`/cars?${params.toString()}`, { signal });
    return response.data;
  } catch (error) {
    if (axios.isCancel(error)) throw error;
    throw createServiceError(error, 'Nie udało się pobrać samochodów.');
  }
}

export async function getCarById(id: string, signal?: AbortSignal): Promise<Car> {
  try {
    const response = await apiClient.get<Car>(`/cars/${encodeURIComponent(id)}`, { signal });
    return response.data;
  } catch (error) {
    if (axios.isCancel(error)) throw error;
    throw createServiceError(error, 'Nie udało się pobrać samochodu.');
  }
}

export async function getEquipment(signal?: AbortSignal): Promise<Equipment[]> {
  try {
    const response = await apiClient.get<Equipment[]>('/equipment', { signal });
    return response.data;
  } catch (error) {
    if (axios.isCancel(error)) throw error;
    throw createServiceError(error, 'Nie udało się pobrać wyposażenia.');
  }
}

export async function updateCarEquipment(carId: string, equipmentIds: string[]): Promise<void> {
  try {
    await apiClient.put(`/cars/${encodeURIComponent(carId)}/equipment`, { equipmentIds });
  } catch (error) {
    throw createServiceError(error, 'Nie udało się zapisać wyposażenia.');
  }
}

export async function createCar(values: CarFormValues): Promise<Car> {
  try {
    const { equipmentIds, ...carData } = values;
    const response = await apiClient.post<Car>('/cars', carData);
    await updateCarEquipment(response.data.id, equipmentIds);
    return await getCarById(response.data.id);
  } catch (error) {
    throw createServiceError(error, 'Nie udało się dodać samochodu.');
  }
}

export async function updateCar(id: string, values: CarFormValues): Promise<Car> {
  try {
    const { equipmentIds, ...carData } = values;
    await apiClient.put(`/cars/${encodeURIComponent(id)}`, carData);
    await updateCarEquipment(id, equipmentIds);
    return await getCarById(id);
  } catch (error) {
    throw createServiceError(error, 'Nie udało się zaktualizować samochodu.');
  }
}

export async function uploadCarPhoto(carId: string, file: File): Promise<CarPhoto> {
  try {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post<CarPhoto>(`/cars/${encodeURIComponent(carId)}/photos`, formData);
    return response.data;
  } catch (error) {
    throw createServiceError(error, 'Nie udało się wysłać zdjęcia.');
  }
}

export async function deleteCarPhoto(carId: string, photoId: string): Promise<void> {
  try {
    await apiClient.delete(`/cars/${encodeURIComponent(carId)}/photos/${encodeURIComponent(photoId)}`);
  } catch (error) {
    throw createServiceError(error, 'Nie udało się usunąć zdjęcia.');
  }
}

export function getCarPhotoUrl(url: string): string {
  return new URL(url, import.meta.env.VITE_API_URL).toString();
}

export async function deleteCar(id: string): Promise<void> {
  try {
    await apiClient.delete(`/cars/${encodeURIComponent(id)}`);
  } catch (error) {
    throw createServiceError(error, 'Nie udało się usunąć samochodu.');
  }
}
