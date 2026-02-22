<script setup>
import TopBar from './components/Layout/TopBar.vue';
import SideBar from './components/Layout/SideBar.vue';
import RoomCanvas from './components/Scene/RoomCanvas.vue';
</script>

<template>
  <div class="app-layout">
    <TopBar class="header" />

    <div class="main-content">
      <SideBar class="sidebar" />

      <main class="canvas-area">
        <RoomCanvas />
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  /* Evita scrollbars dobles */
}

.header {
  flex: 0 0 auto;
  /* No encoger ni estirar */
}

.main-content {
  display: flex;
  flex: 1;
  /* Ocupa el resto de la altura */
  overflow: hidden;
}

.sidebar {
  flex: 0 0 auto;
}

.canvas-area {
  flex: 1;
  /* Ocupa el resto del ancho */
  position: relative;
  background-color: #f0f0f0;
}
</style>