<template>
  <div>
    <div class="d-flex align-center justify-space-between mb-4">
      <div>
        <div class="text-h5">Routes</div>
        <div class="text-body-2 text-medium-emphasis">
          Define method + path and a fixed response.
        </div>
      </div>
      <v-btn @click="openCreate">New Route</v-btn>
    </div>

    <v-card>
      <v-card-text>
        <v-alert v-if="error" type="error" variant="tonal" class="mb-4">
          {{ error }}
        </v-alert>

        <v-data-table
          :headers="headers"
          :items="items"
          :loading="loading"
          item-key="id"
          density="comfortable"
        >
          <template #item.enabled="{ item }">
            <v-chip :color="item.enabled ? 'green' : 'grey'" variant="tonal" label>
              {{ item.enabled ? "Enabled" : "Disabled" }}
            </v-chip>
          </template>

          <template #item.preview="{ item }">
            <code class="text-caption">{{ previewUrl(item) }}</code>
          </template>

          <template #item.actions="{ item }">
            <v-btn size="small" variant="text" @click="openEdit(item)">Edit</v-btn>
            <v-btn size="small" variant="text" color="error" @click="askDelete(item)">Delete</v-btn>
          </template>
        </v-data-table>
      </v-card-text>
    </v-card>

    <!-- Create/Edit Dialog -->
    <v-dialog v-model="dlg" max-width="760">
      <v-card>
        <v-card-title>
          {{ editing ? "Edit Route" : "New Route" }}
        </v-card-title>

        <v-card-text>
          <v-alert v-if="formError" type="error" variant="tonal" class="mb-4">
            {{ formError }}
          </v-alert>

          <v-row>
            <v-col cols="12" md="4">
              <v-select v-model="form.method" :items="methods" label="HTTP Method" />
            </v-col>
            <v-col cols="12" md="8">
              <v-text-field
                v-model="form.path"
                label="Path (e.g. /api/products)"
                placeholder="/api/products"
              />
            </v-col>

            <v-col cols="12" md="4">
              <v-select
                v-model="form.contentType"
                :items="contentTypes"
                label="Content Type"
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-text-field
                v-model.number="form.statusCode"
                label="Status Code"
                type="number"
                min="100"
                max="599"
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-switch v-model="form.enabled" label="Enabled" />
            </v-col>

            <v-col cols="12">
              <v-textarea
                v-model="form.responseBody"
                label="Fixed Response Body"
                rows="10"
                auto-grow
              />
              <div class="text-caption text-medium-emphasis mt-1">
                Tip: if content type is <b>json</b>, paste JSON text (it will be served as-is).
              </div>
            </v-col>

            <v-col cols="12">
              <div class="text-caption text-medium-emphasis">Preview URL</div>
              <code class="text-caption">{{ previewUrl(form) }}</code>
            </v-col>
          </v-row>
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dlg = false">Cancel</v-btn>
          <v-btn :loading="saving" @click="save">{{ editing ? "Save" : "Create" }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Delete confirm -->
    <v-dialog v-model="dlgDelete" max-width="520">
      <v-card>
        <v-card-title>Delete route?</v-card-title>
        <v-card-text>
          This will remove:
          <div class="mt-2">
            <code>{{ deleting ? deleting.method : "" }} {{ deleting ? deleting.path : "" }}</code>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dlgDelete = false">Cancel</v-btn>
          <v-btn color="error" :loading="deletingBusy" @click="doDelete">Delete</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { api } from "../services/api";
import { user } from "../services/authStore";

const me = computed(() => user.value);

const apiBase = import.meta.env.VITE_API_BASE || "http://localhost:3000";
const baseUrl = computed(() => (me.value ? `${apiBase}/routes/${me.value.routeId}` : ""));

const headers = [
  { title: "Method", key: "method", width: 90 },
  { title: "Path", key: "path" },
  { title: "Type", key: "contentType", width: 90 },
  { title: "Status", key: "statusCode", width: 90 },
  { title: "Enabled", key: "enabled", width: 110 },
  { title: "Preview", key: "preview" },
  { title: "Actions", key: "actions", sortable: false, width: 160 },
];

const methods = ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"];
const contentTypes = ["text", "json", "xml"];

const items = ref([]);
const loading = ref(false);
const error = ref("");

const dlg = ref(false);
const editing = ref(false);
const saving = ref(false);
const formError = ref("");

const form = ref({
  id: null,
  method: "GET",
  path: "/api/example",
  contentType: "json",
  statusCode: 200,
  responseBody: `{"ok": true}`,
  enabled: true,
});

const dlgDelete = ref(false);
const deleting = ref(null);
const deletingBusy = ref(false);

function normalizePath(p) {
  if (!p) return "/";
  let s = String(p).trim();
  if (!s.startsWith("/")) s = "/" + s;
  if (s.length > 1 && s.endsWith("/")) s = s.slice(0, -1);
  return s;
}

function previewUrl(routeLike) {
  const p = normalizePath(routeLike?.path || "");
  return baseUrl.value ? `${baseUrl.value}${p}` : "";
}

async function fetchRoutes() {
  error.value = "";
  loading.value = true;
  try {
    const res = await api.get("/mock-routes");
    // backend stores enabled as 0/1; make boolean for UI
    items.value = (res.data || []).map((r) => ({ ...r, enabled: !!r.enabled }));
  } catch (e) {
    error.value = e?.response?.data?.error || "Failed to load routes";
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editing.value = false;
  formError.value = "";
  form.value = {
    id: null,
    method: "GET",
    path: "/api/example",
    contentType: "json",
    statusCode: 200,
    responseBody: `{"ok": true}`,
    enabled: true,
  };
  dlg.value = true;
}

function openEdit(item) {
  editing.value = true;
  formError.value = "";
  form.value = {
    id: item.id,
    method: item.method,
    path: item.path,
    contentType: item.contentType,
    statusCode: item.statusCode,
    responseBody: item.responseBody,
    enabled: !!item.enabled,
  };
  dlg.value = true;
}

function askDelete(item) {
  deleting.value = item;
  dlgDelete.value = true;
}

async function doDelete() {
  if (!deleting.value) return;
  deletingBusy.value = true;
  try {
    await api.delete(`/mock-routes/${deleting.value.id}`);
    dlgDelete.value = false;
    deleting.value = null;
    await fetchRoutes();
  } catch (e) {
    error.value = e?.response?.data?.error || "Delete failed";
  } finally {
    deletingBusy.value = false;
  }
}

function validate() {
  formError.value = "";
  if (!form.value.method) formError.value = "Method is required";
  form.value.path = normalizePath(form.value.path);
  if (!form.value.path) formError.value = "Path is required";
  if (!form.value.contentType) formError.value = "Content type is required";

  const sc = Number(form.value.statusCode);
  if (!Number.isInteger(sc) || sc < 100 || sc > 599) formError.value = "Status code must be 100–599";

  return !formError.value;
}

async function save() {
  if (!validate()) return;

  saving.value = true;
  try {
    const payload = {
      method: form.value.method,
      path: form.value.path,
      contentType: form.value.contentType,
      statusCode: Number(form.value.statusCode),
      responseBody: form.value.responseBody ?? "",
      enabled: !!form.value.enabled,
    };

    if (editing.value && form.value.id) {
      await api.put(`/mock-routes/${form.value.id}`, payload);
    } else {
      await api.post("/mock-routes", payload);
    }

    dlg.value = false;
    await fetchRoutes();
  } catch (e) {
    formError.value = e?.response?.data?.error || "Save failed";
  } finally {
    saving.value = false;
  }
}

onMounted(fetchRoutes);
</script>
