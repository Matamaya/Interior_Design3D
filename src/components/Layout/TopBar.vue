<script setup>
import { useRoomStore } from '@/stores/roomStore';

const store = useRoomStore();
</script>

<template>
  <header class="top-bar">
    <div class="brand">
      <span class="logo">🏠</span>
      <h1>Interior Designer 3D</h1>
    </div>

    <div v-if="store.isLoading" class="loading-badge">
      Cargando modelo... ⏳
    </div>

    <button @click="store.triggerClear()" class="clear-btn">
      🗑️ Limpiar Sala
    </button>
  </header>
</template>

<style scoped>
.top-bar {
  background-color: #2c3e50;
  color: white;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  flex-shrink: 0;
  z-index: 10;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

h1 {
  font-size: 1.1rem;
  font-weight: 500;
  margin: 0;
}

.loading-badge {
  background-color: #f1c40f;
  color: #2c3e50;
  padding: 5px 10px;
  border-radius: 12px;
  font-size: 0.85rem;
  font-weight: bold;
  animation: pulse 1s infinite;
}

.clear-btn {
  background-color: #e74c3c;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  transition: background 0.2s;
}

.clear-btn:hover {
  background-color: #c0392b;
}

@keyframes pulse {
  0% {
    opacity: 1;
  }

  50% {
    opacity: 0.7;
  }

  100% {
    opacity: 1;
  }
}
</style>