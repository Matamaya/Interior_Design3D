import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useRoomStore = defineStore('room', () => {
  // Estado
  const isLoading = ref(false);
  const clearTrigger = ref(0); // Usamos un contador como "señal"
  const isVerticalMode = ref(false); // Modo Movimiento Vertical (Y)

  // Acciones
  const setLoading = (val) => {
    isLoading.value = val;
  };

  const triggerClear = () => {
    clearTrigger.value++; // Al cambiar el número, el Canvas reaccionará
  };

  const toggleVerticalMode = () => {
    isVerticalMode.value = !isVerticalMode.value;
  };

  return { isLoading, clearTrigger, isVerticalMode, setLoading, triggerClear, toggleVerticalMode };
});