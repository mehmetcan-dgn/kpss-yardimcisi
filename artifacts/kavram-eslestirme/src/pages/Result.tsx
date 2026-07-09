import { useEffect, useState } from "react";
import { useParams, useLocation, Link } from "wouter";
import { getExercise, Exercise } from "../lib/exercises";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { Trophy, RefreshCw, LayoutDashboard, ArrowRight } from "lucide-react";

export default function Result() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [result, setResult] = useState<{correct: number, total: number} | null>(null);

  useEffect(() => {
    if (id) {
      getExercise(id)
        .then(data => setExercise(data))
        .catch(() => setLocation("/dashboard"));
      
      const savedResult = sessionStorage.getItem(`result_${id}`);
      if (savedResult) {
        try {
          setResult(JSON.parse(savedResult));
        } catch {
          setLocation("/dashboard");
        }
      } else {
        // Fallback if no result (user navigated here directly)
        setLocation("/dashboard");
      }
    }
  }, [id, setLocation]);

  useEffect(() => {
    if (result && result.total > 0) {
      const percentage = result.correct / result.total;
      if (percentage >= 0.8) {
        // High score confetti
        const duration = 3000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

        const interval: any = setInterval(function() {
          const timeLeft = animationEnd - Date.now();
          if (timeLeft <= 0) {
            return clearInterval(interval);
          }
          const particleCount = 50 * (timeLeft / duration);
          confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
          confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
        }, 250);
      } else if (percentage >= 0.5) {
        // Mild confetti
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    }
  }, [result]);

  const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

  if (!exercise || !result) return null;

  const percentage = Math.round((result.correct / result.total) * 100);
  let message = "";
  let badgeColor = "bg-primary text-primary-foreground";

  if (percentage === 100) {
    message = "Kusursuz! Tüm kavramları mükemmel eşleştirdin.";
    badgeColor = "bg-green-500 text-white";
  } else if (percentage >= 80) {
    message = "Harika iş! Konuyu büyük ölçüde kavramışsın.";
  } else if (percentage >= 50) {
    message = "İyi bir deneme ama biraz daha pratik yapman gerekebilir.";
    badgeColor = "bg-secondary text-white";
  } else {
    message = "Bu konu üzerinde biraz daha çalışmalısın. Pes etme!";
    badgeColor = "bg-destructive text-white";
  }

  return (
    <div className="flex-1 flex items-center justify-center p-4 bg-background/50">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", bounce: 0.5 }}
        className="w-full max-w-md bg-card border rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary via-secondary to-primary"></div>
        
        <div className={`w-20 h-20 mx-auto rounded-2xl flex items-center justify-center mb-6 shadow-inner ${badgeColor}`}>
          <Trophy className="w-10 h-10" />
        </div>

        <h1 className="text-3xl font-extrabold mb-2">{percentage}% Başarı</h1>
        <p className="text-muted-foreground font-medium mb-8">
          {result.correct} doğru, {result.total - result.correct} yanlış ({result.total} terim)
        </p>

        <div className="bg-muted/50 rounded-xl p-4 mb-8">
          <p className="text-lg font-medium text-foreground">{message}</p>
        </div>

        <div className="flex flex-col gap-3">
          <Link href={`/play/${exercise.id}`}>
            <Button size="lg" className="w-full h-14 font-bold text-lg gap-2 hover-elevate">
              <RefreshCw className="w-5 h-5" /> Tekrar Oyna
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button size="lg" variant="outline" className="w-full h-14 font-bold text-lg gap-2">
              <LayoutDashboard className="w-5 h-5" /> Dashboard'a Dön
            </Button>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
