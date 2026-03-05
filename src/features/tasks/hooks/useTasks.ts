import { useState, useEffect, useCallback, useRef } from 'react';
import { useToast } from '@/shared/hooks';
import { taskService } from '../services';
import { useGoogleCalendar } from './useGoogleCalendar';
import { TaskData } from '../types';

// Detects any Supabase/network error (PostgrestError is a plain object, not an Error instance)
const isDbLevelError = (err: unknown): boolean => {
  if (!err) return false;
  // Network-level errors (TypeError: Failed to fetch, etc.)
  if (err instanceof TypeError) return true;
  if (err instanceof Error) {
    const m = err.message.toLowerCase();
    return m.includes('fetch') || m.includes('network') || m.includes('err_');
  }
  // Supabase PostgrestError: plain object with { code, message, details, hint }
  if (typeof err === 'object') {
    return 'code' in err || 'details' in err || 'hint' in err;
  }
  return false;
};

export const useTasks = () => {
  const [tasks, setTasks] = useState<TaskData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDbError, setIsDbError] = useState(false);
  // Ref so callers can read the latest value synchronously after async operations
  const isDbErrorRef = useRef(false);
  const { toast } = useToast();
  
  const setIsDbErrorWithRef = (val: boolean) => {
    isDbErrorRef.current = val;
    setIsDbError(val);
  };

  // Hook de Google Calendar
  const { addTaskToCalendar, updateTaskInCalendar, isGoogleLoaded, initializeGoogleAPI } = useGoogleCalendar();

  // Cargar tareas al inicializar
  const loadTasks = useCallback(async () => {
    try {
      if (import.meta.env.DEV) {
        console.log('🔄 [DEBUG] Iniciando carga de tareas...');
      }
      setLoading(true);
      setError(null);
      setIsDbErrorWithRef(false);

      const taskDataArray = await taskService.getTasks();
      if (import.meta.env.DEV) {
        console.log('✅ [DEBUG] Tareas cargadas desde Supabase:', taskDataArray);
      }
      setTasks(taskDataArray);
      
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('❌ [DEBUG] Error al cargar tareas:', err);
      }
      const message = err instanceof Error ? err.message : (
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: unknown }).message)
          : 'Error al cargar tareas'
      );
      
      const isConnectionError = isDbLevelError(err);
        
      setError(message);
      setIsDbErrorWithRef(isConnectionError);
      
      if (!isConnectionError) {
        toast({
          title: "Error",
          description: message,
          variant: "destructive"
        });
      }
    } finally {
      setLoading(false);
      if (import.meta.env.DEV) {
        console.log('🏁 [DEBUG] Carga de tareas finalizada');
      }
    }
  }, [toast]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const createTask = useCallback(async (taskData: TaskData): Promise<boolean> => {
    try {
      console.log('🚀 [DEBUG] Creando nueva tarea:', taskData);
      setError(null);
      setIsDbErrorWithRef(false);
      let calendarEventId: string | null = null;

      // Si el usuario quiere agregar a Google Calendar
      if (taskData.addToGoogleCalendar) {
        console.log('📅 [DEBUG] Agregando a Google Calendar...');
        if (!isGoogleLoaded) {
          console.log('🔄 [DEBUG] Inicializando Google API...');
          await initializeGoogleAPI();
        }
        calendarEventId = await addTaskToCalendar(taskData);
        console.log('✅ [DEBUG] Evento creado en Google Calendar:', calendarEventId);
      }

      // Intentar crear tarea en la base de datos
      try {
        console.log('💾 [DEBUG] Guardando tarea en Supabase...');
        const createdTask = await taskService.createTask(taskData);
        console.log('✅ [DEBUG] Tarea guardada en Supabase:', createdTask);

        if (calendarEventId) {
          await taskService.updateTaskCalendarId(createdTask.id, calendarEventId);
          createdTask.addToGoogleCalendar = true;
        }

        setTasks(prev => [createdTask, ...prev]);
        
        toast({
          title: "✅ Tarea creada",
          description: `"${taskData.title}" ha sido guardada${calendarEventId ? ' y agregada al calendario' : ''}.`,
        });

        // Refresh adicional para asegurar sincronización
        setTimeout(() => { loadTasks(); }, 500);

        return true;

      } catch (dbErr) {
        console.warn('⚠️ [DEBUG] Error de DB al crear tarea:', dbErr);

        // Mark as DB error so caller and UI can react immediately
        setIsDbErrorWithRef(true);

        if (calendarEventId) {
          // Calendar worked even though DB failed
          toast({
            title: "✅ Tarea en Calendar",
            description: `"${taskData.title}" se agregó al calendario. La BD no está disponible — se guardará localmente.`,
            variant: "default"
          });
          return true; // Calendar save counts as success
        }

        // No calendar, no DB — signal caller to handle local fallback
        return false;
      }

    } catch (err) {
      console.error('❌ [DEBUG] Error al crear tarea:', err);
      const message = err instanceof Error ? err.message : 'Error al crear tarea';
      if (isDbLevelError(err)) {
        setIsDbErrorWithRef(true);
      } else {
        setError(message);
        toast({
          title: "Error",
          description: message,
          variant: "destructive"
        });
      }
      return false;
    }
  }, [toast, addTaskToCalendar, isGoogleLoaded, initializeGoogleAPI, loadTasks]);

  const updateTask = useCallback(async (id: string, updates: Partial<TaskData>): Promise<boolean> => {
    try {
      setError(null);
      
      const updatedTask = await taskService.updateTask(id, updates);

      // Actualizar estado local
      setTasks(prev => prev.map(task => 
        task.id === id ? updatedTask : task
      ));

      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al actualizar tarea';
      setError(message);
      toast({
        title: "Error",
        description: message,
        variant: "destructive"
      });
      return false;
    }
  }, [toast]);

  const deleteTask = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null);

      // Obtener la tarea antes de eliminarla para el toast
      const task = tasks.find(t => t.id === id);
      
      await taskService.deleteTask(id);

      // Actualizar estado local
      setTasks(prev => prev.filter(task => task.id !== id));
      
      if (task) {
        toast({
          title: "🗑️ Tarea eliminada",
          description: `"${task.title}" ha sido eliminada.`,
          variant: "destructive"
        });
      }

      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al eliminar tarea';
      setError(message);
      toast({
        title: "Error",
        description: message,
        variant: "destructive"
      });
      return false;
    }
  }, [tasks, toast]);

  const toggleTaskComplete = useCallback(async (id: string): Promise<boolean> => {
    const task = tasks.find(t => t.id === id);
    if (!task) return false;

    const newCompleted = !task.completed;
    const success = await updateTask(id, { completed: newCompleted });
    
    if (success) {
      toast({
        title: newCompleted ? "✅ Tarea completada" : "📝 Tarea restaurada",
        description: `"${task.title}" ${newCompleted ? 'completada' : 'marcada como pendiente'}.`,
      });

      // Actualizar color en Google Calendar si la tarea estaba sincronizada
      if (task.addToGoogleCalendar) {
        // Buscar el calendar_id en la base de datos
        const dbTask = await taskService.getTaskById(id);
        if (dbTask && dbTask.addToGoogleCalendar) {
          // Nota: Aquí necesitaríamos el calendar_id real de la base de datos
          // Por ahora simulamos con el ID de la tarea
          await updateTaskInCalendar(id, newCompleted, task.color);
        }
      }
    }
    
    return success;
  }, [tasks, updateTask, updateTaskInCalendar, toast]);

  return {
    tasks,
    loading,
    error,
    isDbError,
    isDbErrorRef,
    createTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    refreshTasks: loadTasks,
    initializeGoogleAPI,
    isGoogleLoaded
  };
};
