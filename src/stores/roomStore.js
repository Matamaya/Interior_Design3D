import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useRoomStore = defineStore('room', () => {
  // Estado
  const isLoading = ref(false);
  const clearTrigger = ref(0); // Usamos un contador como "señal"

  // Acciones
  const setLoading = (val) => {
    isLoading.value = val;
  };

  const triggerClear = () => {
    clearTrigger.value++; // Al cambiar el número, el Canvas reaccionará
  };

  return { isLoading, clearTrigger, setLoading, triggerClear };
});