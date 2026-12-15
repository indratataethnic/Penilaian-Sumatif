import { doc, onSnapshot, setDoc, getDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { AppStoredData, loadStoredData, saveStoredData, migrateSubjectsData } from './storage';

const CLASS_DOC_ID = 'kelas_5a';
const COLLECTION_NAME = 'class_records';

/**
 * Save class assessment data to Firestore cloud
 */
export async function saveToCloud(data: AppStoredData): Promise<void> {
  const path = `${COLLECTION_NAME}/${CLASS_DOC_ID}`;
  try {
    const docRef = doc(db, COLLECTION_NAME, CLASS_DOC_ID);
    await setDoc(docRef, {
      id: CLASS_DOC_ID,
      students: data.students,
      subjects: data.subjects,
      columns: data.columns,
      grades: data.grades,
      settings: data.settings,
      updatedAt: new Date().toISOString(),
    });
    // Also keep local storage in sync
    saveStoredData(data);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Subscribe to real-time changes in Firestore.
 * Automatically synchronizes cloud state across teacher laptops and parent mobile phones.
 */
export function subscribeToCloudData(
  onDataLoaded: (data: AppStoredData) => void,
  onSyncStateChange?: (state: 'synced' | 'syncing' | 'error') => void
) {
  const path = `${COLLECTION_NAME}/${CLASS_DOC_ID}`;
  const docRef = doc(db, COLLECTION_NAME, CLASS_DOC_ID);

  const unsubscribe = onSnapshot(
    docRef,
    async (snapshot) => {
      onSyncStateChange?.('syncing');

      if (snapshot.exists()) {
        const cloudData = snapshot.data();
        if (cloudData && Array.isArray(cloudData.students)) {
          const rawFormatted: AppStoredData = {
            students: cloudData.students,
            subjects: cloudData.subjects,
            columns: cloudData.columns,
            grades: cloudData.grades,
            settings: cloudData.settings,
          };
          const { data: formatted, migrated } = migrateSubjectsData(rawFormatted);
          saveStoredData(formatted);
          onDataLoaded(formatted);
          if (migrated) {
            try {
              await setDoc(docRef, {
                id: CLASS_DOC_ID,
                students: formatted.students,
                subjects: formatted.subjects,
                columns: formatted.columns,
                grades: formatted.grades,
                settings: formatted.settings,
                updatedAt: new Date().toISOString(),
              });
            } catch (err) {
              console.error('Failed to persist migrated Seni Budaya subject to cloud:', err);
            }
          }
          onSyncStateChange?.('synced');
          return;
        }
      }

      // If document does not exist yet on cloud, seed it from local/sample data
      const local = loadStoredData();
      try {
        await setDoc(docRef, {
          id: CLASS_DOC_ID,
          students: local.students,
          subjects: local.subjects,
          columns: local.columns,
          grades: local.grades,
          settings: local.settings,
          updatedAt: new Date().toISOString(),
        });
        onDataLoaded(local);
        onSyncStateChange?.('synced');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    (error) => {
      onSyncStateChange?.('error');
      console.error('Firestore sync listener error:', error);
      handleFirestoreError(error, OperationType.GET, path);
    }
  );

  return unsubscribe;
}
