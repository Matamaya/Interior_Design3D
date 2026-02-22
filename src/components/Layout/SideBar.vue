<script setup>
import { ref } from 'vue';
import DraggableItem from '../Scene/DraggableItem.vue';

// Lista simulada de muebles
const furnitureItems = ref([
  { id: '1', type: 'furniture', name: 'Silla', icon: '🪑', modelUrl: '/models/makima.glb', scale: 1 },
  { id: '2', type: 'furniture', name: 'Mesa', icon: '🔲', modelUrl: '/models/rei.glb', scale: 1 },
]);

// Lista de PINTURAS / TEXTURAS
const textureItems = ref([
  { id: 't1', type: 'texture', name: 'Pared Azul', icon: '🟦', color: '#3498db' },
  { id: 't2', type: 'texture', name: 'Pared Salmón', icon: '🟥', color: '#e74c3c' },
  { id: 't3', type: 'texture', name: 'Suelo Gris', icon: '⬜', color: '#95a5a6' },
  { id: 't4', type: 'texture', name: 'Parquet', icon: '🟫', color: '#d35400' }, // Usamos marrón por ahora
]);
</script>

<template>
  <aside class="sidebar">
    <h3>Muebles</h3>
    <div class="items-grid">
      <DraggableItem v-for="item in furnitureItems" :key="item.id" :item="item" />
    </div>

    <hr class="separator" />

    <h3>Pinturas</h3>
    <div class="items-grid">
      <DraggableItem v-for="item in textureItems" :key="item.id" :item="item" />
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  width: 250px;
  background: white;
  padding: 20px;
  border-right: 1px solid #eee;
  overflow-y: auto;
}

.items-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.separator {
  margin: 20px 0;
  border: 0;
  border-top: 1px solid #eee;
}

h3 {
  margin-top: 0;
  color: #333;
  font-size: 1.1rem;
}
</style>