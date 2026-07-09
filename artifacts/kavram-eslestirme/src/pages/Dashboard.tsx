import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "../hooks/useAuth";
import { Exercise, getExercises, deleteExercise } from "../lib/exercises";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Play, Edit2, Trash2, Library, Clock } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

export default function Dashboard() {
  const { user } = useAuth();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const loadExercises = async () => {
    if (!user) return;
    try {
      const data = await getExercises(user.uid);
      setExercises(data);
    } catch (error: any) {
      toast({ title: "Hata", description: "Egzersizler yüklenemedi", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExercises();
  }, [user]);

  const handleDelete = async (id: string) => {
    if (!confirm("Bu egzersizi silmek istediğinizden emin misiniz?")) return;
    
    try {
      await deleteExercise(id);
      setExercises(exercises.filter(ex => ex.id !== id));
      toast({ title: "Silindi", description: "Egzersiz başarıyla silindi." });
    } catch (error) {
      toast({ title: "Hata", description: "Silme işlemi başarısız.", variant: "destructive" });
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-10">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Setlerim</h1>
          <p className="text-muted-foreground mt-1">Öğrenme setlerini yönet ve oyuna başla</p>
        </div>
        <Link href="/editor">
          <Button className="font-bold gap-2 hover-elevate">
            <Plus className="w-5 h-5" /> Yeni Set Oluştur
          </Button>
        </Link>
      </div>

      {exercises.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-dashed rounded-3xl p-12 text-center flex flex-col items-center justify-center"
        >
          <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center mb-6">
            <Library className="w-10 h-10 text-primary" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Henüz setin yok</h2>
          <p className="text-muted-foreground max-w-md mb-8">
            Kendi çalışma kavramlarını ve kategorilerini ekleyerek ilk setini oluştur.
          </p>
          <Link href="/editor">
            <Button size="lg" className="font-bold">Hemen Oluştur</Button>
          </Link>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {exercises.map((exercise, i) => (
              <motion.div
                key={exercise.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: i * 0.05 }}
                className="group relative bg-card border rounded-2xl p-6 flex flex-col hover-elevate transition-shadow"
              >
                <div className="flex-1">
                  <h3 className="text-xl font-bold mb-2 line-clamp-1" title={exercise.title}>
                    {exercise.title}
                  </h3>
                  {exercise.description && (
                    <p className="text-muted-foreground text-sm line-clamp-2 mb-4">
                      {exercise.description}
                    </p>
                  )}
                  
                  <div className="flex flex-wrap gap-2 mb-6">
                    <div className="text-xs font-medium bg-secondary/10 text-secondary px-2.5 py-1 rounded-md">
                      {exercise.categories?.length || 0} Kategori
                    </div>
                    <div className="text-xs font-medium bg-primary/10 text-primary px-2.5 py-1 rounded-md">
                      {exercise.items?.length || 0} Terim
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-auto pt-4 border-t">
                  <div className="flex items-center text-xs text-muted-foreground gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    {exercise.createdAt ? format(exercise.createdAt.toDate(), "d MMM yyyy", { locale: tr }) : "Yeni"}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => setLocation(`/editor/${exercise.id}`)}
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => handleDelete(exercise.id)}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    <Link href={`/play/${exercise.id}`}>
                      <Button size="icon" className="h-8 w-8 rounded-full ml-1 bg-primary text-primary-foreground hover-elevate">
                        <Play className="w-4 h-4 ml-0.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
