import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { uploadCarPhoto } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';

interface CarPhotoUploadProps {
  carId: string;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function CarPhotoUpload({ carId }: CarPhotoUploadProps) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState('');
  const uploadMutation = useMutation({
    mutationFn: (selectedFile: File) => uploadCarPhoto(carId, selectedFile),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.car(carId) });
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setValidationError('Wybierz zdjęcie do wysłania.');
      return;
    }
    setValidationError('');
    uploadMutation.mutate(file);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0] ?? null;
    setFile(selectedFile);
    setValidationError('');
    uploadMutation.reset();
    if (selectedFile && !ACCEPTED_TYPES.includes(selectedFile.type)) {
      setValidationError('Wybierz plik JPG, PNG lub WebP.');
    } else if (selectedFile && selectedFile.size > MAX_FILE_SIZE) {
      setValidationError('Maksymalny rozmiar zdjęcia to 5 MB.');
    }
  }

  return (
    <form className="car-photo-upload card p-3 mt-4" onSubmit={handleSubmit}>
      <h2 className="h5">Dodaj zdjęcie</h2>
      <label className="form-label" htmlFor="car-photo-file">Plik zdjęcia (JPG, PNG, WebP, maks. 5 MB)</label>
      <input
        ref={inputRef}
        id="car-photo-file"
        className="form-control"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
      />
      {validationError && <p className="alert alert-danger mt-3 mb-0" role="alert">{validationError}</p>}
      {uploadMutation.isError && <p className="alert alert-danger mt-3 mb-0" role="alert">{uploadMutation.error.message}</p>}
      {uploadMutation.isSuccess && <p className="alert alert-success mt-3 mb-0" role="status">Zdjęcie dodano do galerii.</p>}
      <button
        className="button button-primary btn btn-primary mt-3 align-self-start"
        type="submit"
        disabled={!file || Boolean(validationError) || uploadMutation.isPending}
      >
        {uploadMutation.isPending ? 'Wysyłanie…' : 'Wyślij zdjęcie'}
      </button>
    </form>
  );
}
