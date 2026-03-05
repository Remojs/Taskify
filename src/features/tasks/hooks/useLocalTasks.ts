import { useState, useCallback } from 'react';
import { useToast } from '@/shared/hooks';
import { TaskData } from '../types';

const STORAGE_KEY = 'taskify_emergency_tasks';

function loadFromStorage(): TaskData[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as TaskData[]).map((t) => ({
      ...t,
      createdAt: new Date(t.createdAt),
    }));
  } catch {
    return [];
  }
}

function saveToStorage(tasks: TaskData[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

export const useLocalTasks = () => {
  const [localTasks, setLocalTasks] = useState<TaskData[]>(loadFromStorage);
  const { toast } = useToast();

  const createLocalTask = useCallback(
    (task: TaskData): TaskData => {
      const newTask: TaskData = {
        ...task,
        id: `local_${crypto.randomUUID()}`,
        addToGoogleCalendar: false,
        isLocal: true,
      };
      setLocalTasks((prev) => {
        const updated = [newTask, ...prev];
        saveToStorage(updated);
        return updated;
      });
      toast({
        title: '📦 Tarea guardada localmente',
        description: `"${task.title}" guardada en modo emergencia.`,
      });
      return newTask;
    },
    [toast]
  );

  const deleteLocalTask = useCallback((id: string) => {
    setLocalTasks((prev) => {
      const updated = prev.filter((t) => t.id !== id);
      saveToStorage(updated);
      return updated;
    });
  }, []);

  const toggleLocalTask = useCallback((id: string) => {
    setLocalTasks((prev) => {
      const updated = prev.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      );
      saveToStorage(updated);
      return updated;
    });
  }, []);

  const clearLocalTasks = useCallback(() => {
    setLocalTasks([]);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return {
    localTasks,
    createLocalTask,
    deleteLocalTask,
    toggleLocalTask,
    clearLocalTasks,
  };
};
