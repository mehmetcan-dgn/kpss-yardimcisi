import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  serverTimestamp,
  Timestamp,
  orderBy
} from "firebase/firestore";
import { db } from "./firebase";

export interface Category {
  id: string;
  label: string;
}

export interface Item {
  id: string;
  text: string;
  correctCategoryId: string;
}

export interface Exercise {
  id: string;
  userId: string;
  title: string;
  description?: string;
  categories: Category[];
  items: Item[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

const EXERCISES_COLLECTION = "exercises";

export async function getExercises(userId: string): Promise<Exercise[]> {
  const exercisesRef = collection(db, EXERCISES_COLLECTION);
  const q = query(
    exercisesRef, 
    where("userId", "==", userId)
  );
  
  const snapshot = await getDocs(q);
  // Manual sorting on client because Firestore requires compound index for where() + orderBy()
  const exercises = snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Exercise[];
  
  return exercises.sort((a, b) => {
    const timeA = a.createdAt?.toMillis() || 0;
    const timeB = b.createdAt?.toMillis() || 0;
    return timeB - timeA;
  });
}

export async function getExercise(id: string): Promise<Exercise | null> {
  const docRef = doc(db, EXERCISES_COLLECTION, id);
  const docSnap = await getDoc(docRef);
  
  if (docSnap.exists()) {
    return {
      id: docSnap.id,
      ...docSnap.data()
    } as Exercise;
  }
  
  return null;
}

export async function createExercise(userId: string, data: Omit<Exercise, 'id'|'userId'|'createdAt'|'updatedAt'>): Promise<string> {
  const exercisesRef = collection(db, EXERCISES_COLLECTION);
  const now = serverTimestamp();
  
  const docRef = await addDoc(exercisesRef, {
    ...data,
    userId,
    createdAt: now,
    updatedAt: now
  });
  
  return docRef.id;
}

export async function updateExercise(id: string, data: Partial<Exercise>): Promise<void> {
  const docRef = doc(db, EXERCISES_COLLECTION, id);
  const now = serverTimestamp();
  
  await updateDoc(docRef, {
    ...data,
    updatedAt: now
  });
}

export async function deleteExercise(id: string): Promise<void> {
  const docRef = doc(db, EXERCISES_COLLECTION, id);
  await deleteDoc(docRef);
}
