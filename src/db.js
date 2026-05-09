import { openDB } from 'idb';

const DB_NAME = 'wardflow_db';
const DB_VERSION = 1;

export async function initDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('patients')) {
        const patientStore = db.createObjectStore('patients', { keyPath: 'id', autoIncrement: true });
        patientStore.createIndex('ward', 'ward');
        patientStore.createIndex('status', 'status');
      }
      if (!db.objectStoreNames.contains('wards')) {
        db.createObjectStore('wards', { keyPath: 'id' });
      }
    },
  });
}

export async function addPatient(patient) {
  const db = await initDB();
  return db.add('patients', {
    ...patient,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
}

export async function updatePatient(patient) {
  const db = await initDB();
  return db.put('patients', {
    ...patient,
    updatedAt: new Date().toISOString(),
  });
}

export async function deletePatient(id) {
  const db = await initDB();
  return db.delete('patients', id);
}

export async function getPatients() {
  const db = await initDB();
  return db.getAll('patients');
}

export async function getPatientsByWard(ward) {
  const db = await initDB();
  return db.getAllFromIndex('patients', 'ward', ward);
}

export async function seedWards() {
  const db = await initDB();
  const wards = await db.getAll('wards');
  if (wards.length === 0) {
    const defaultWards = [
      { id: 'emergency', name: 'Emergency', capacity: 10 },
      { id: 'icu', name: 'ICU', capacity: 5 },
      { id: 'pediatrics', name: 'Pediatrics', capacity: 15 },
      { id: 'maternity', name: 'Maternity', capacity: 12 },
      { id: 'general', name: 'General Ward', capacity: 30 },
    ];
    for (const ward of defaultWards) {
      await db.put('wards', ward);
    }
  }
}

export async function getWards() {
  const db = await initDB();
  return db.getAll('wards');
}
