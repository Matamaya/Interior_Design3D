<script setup>
// Recibimos el objeto 'item' como propiedad
const props = defineProps({
    item: {
        type: Object,
        required: true
    }
});

const onDragStart = (event) => {
    // Serializamos el objeto item para enviarlo al Canvas
    event.dataTransfer.setData('application/json', JSON.stringify(props.item));
    event.dataTransfer.effectAllowed = 'copy';
};
</script>

<template>
    <div class="draggable-card" draggable="true" @dragstart="onDragStart">
        <div class="icon">{{ item.icon }}</div>
        <div class="name">{{ item.name }}</div>
    </div>
</template>

<style scoped>
.draggable-card {
    border: 1px solid #eee;
    border-radius: 8px;
    padding: 15px 10px;
    text-align: center;
    cursor: grab;
    background-color: white;
    transition: all 0.2s ease;
    user-select: none;
}

.draggable-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
    border-color: #ccc;
}

.draggable-card:active {
    cursor: grabbing;
}

.icon {
    font-size: 2.5rem;
    margin-bottom: 5px;
}

.name {
    font-size: 0.9rem;
    color: #555;
    font-weight: 500;
}
</style>