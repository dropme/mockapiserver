<template>
  <v-app>
    <v-main>
      <v-container class="py-10" style="max-width: 520px;">
        <div class="text-h5 mb-2">Mock API Builder</div>
        <div class="text-body-2 mb-6 text-medium-emphasis">
          Create mock REST endpoints under your personal routeId.
        </div>
        <router-view />
      </v-container>
    </v-main>
  </v-app>
</template>
