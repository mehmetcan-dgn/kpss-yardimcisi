import { useEffect, useRef, useState } from "react";
import { useParams, useLocation } from "wouter";
import { getExercise, Exercise, Item, Category } from "../lib/exercises";
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  useDroppable,
  useDraggable,
} from "@dnd-kit/core";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Check, RefreshCw } from "lucide-react";
import gsap from "gsap";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

// ─── Single draggable card (the current item shown to the user) ───────────────

function CurrentCard({ item }: { item: Item }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: item.id,
    data: { item },
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`
        select-none cursor-grab active:cursor-grabbing
        bg-card border-2 border-primary/40 rounded-2xl shadow-xl
        px-8 py-6 text-center font-semibold text-lg leading-snug
        max-w-sm w-full mx-auto transition-opacity
        ${isDragging ? "opacity-0" : "opacity-100"}
      `}
      style={{ touchAction: "none" }}
    >
      {item.text}
    </div>
  );
}

// ─── Droppable category column ─────────────────────────────────────────────────

function DroppableCategory({
  category,
  items,
  showResults,
  results,
  allCategories,
  correctCategoryOf,
}: {
  category: Category;
  items: Item[];
  showResults: boolean;
  results: Record<string, boolean>;
  allCategories: Category[];
  correctCategoryOf: Record<string, string>; // itemId → correctCategoryId
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: category.id,
    data: { category },
  });

  return (
    <div
      ref={setNodeRef}
      className={`
        flex-1 min-w-[200px] rounded-2xl border-2 flex flex-col
        transition-colors duration-200
        ${isOver ? "border-primary bg-primary/8 scale-[1.02]" : "border-border bg-card/60"}
      `}
    >
      {/* Header */}
      <div
        className={`
          py-3 px-4 rounded-t-xl text-center font-bold text-base border-b
          ${isOver ? "bg-primary/10 border-primary/30" : "bg-card border-border"}
        `}
      >
        {category.label}
      </div>

      {/* Placed items */}
      <div className="flex-1 flex flex-col gap-2 p-3 min-h-[120px]">
        <AnimatePresence>
          {items.map((item) => {
            const isCorrect = results[item.id];
            const correctCatLabel = !isCorrect
              ? allCategories.find((c) => c.id === correctCategoryOf[item.id])?.label
              : null;

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.7, y: -10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 28 }}
                className="relative"
                data-item-id={item.id}
              >
                <div
                  className={`
                    rounded-xl border px-3 py-2 text-sm font-medium text-center transition-colors
                    ${
                      showResults
                        ? isCorrect
                          ? "border-green-500 bg-green-500/10 text-green-700 dark:text-green-400"
                          : "border-red-500 bg-red-500/10 text-red-700 dark:text-red-400"
                        : "border-border bg-background"
                    }
                  `}
                >
                  {item.text}
                </div>

                {/* Correct/wrong indicator dot */}
                {showResults && (
                  <span
                    className={`
                      absolute -right-2 -top-2 w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-bold
                      ${isCorrect ? "bg-green-500" : "bg-red-500"}
                    `}
                  >
                    {isCorrect ? "✓" : "✗"}
                  </span>
                )}

                {/* Correct-answer badge for wrong items */}
                {showResults && !isCorrect && correctCatLabel && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 }}
                    className="mt-1 flex justify-center"
                  >
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[11px] font-semibold shadow-sm">
                      <svg className="w-3 h-3 shrink-0" viewBox="0 0 12 12" fill="none">
                        <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      {correctCatLabel}
                    </span>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {items.length === 0 && (
          <div className="flex-1 flex items-center justify-center text-muted-foreground/50 text-sm font-medium border-2 border-dashed border-border/40 rounded-xl min-h-[80px]">
            Buraya bırak
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Play page ────────────────────────────────────────────────────────────

export default function Play() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [shuffled, setShuffled] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  // Index of the currently shown card
  const [currentIndex, setCurrentIndex] = useState(0);

  // Map: itemId → categoryId  (placements so far)
  const [placements, setPlacements] = useState<Record<string, string>>({});

  // dnd overlay item
  const [activeItem, setActiveItem] = useState<Item | null>(null);

  // result state
  const [showResults, setShowResults] = useState(false);
  const [results, setResults] = useState<Record<string, boolean>>({});

  const cardRef = useRef<HTMLDivElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  );

  useEffect(() => {
    if (!id) return;
    getExercise(id)
      .then((data) => {
        if (data) {
          const s = [...data.items].sort(() => Math.random() - 0.5);
          setExercise(data);
          setShuffled(s);
        } else {
          toast({ title: "Bulunamadı", description: "Egzersiz bulunamadı", variant: "destructive" });
          setLocation("/dashboard");
        }
      })
      .catch(() => {
        toast({ title: "Hata", description: "Yüklenirken hata oluştu", variant: "destructive" });
        setLocation("/dashboard");
      })
      .finally(() => setLoading(false));
  }, [id]);

  // Animate card entrance when currentIndex changes
  useEffect(() => {
    if (!cardRef.current) return;
    gsap.fromTo(
      cardRef.current,
      { opacity: 0, y: -40, scale: 0.88 },
      { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: "back.out(1.4)" }
    );
  }, [currentIndex]);

  const handleDragStart = (e: DragStartEvent) => {
    setActiveItem(e.active.data.current?.item ?? null);
  };

  const handleDragEnd = (e: DragEndEvent) => {
    setActiveItem(null);
    const { active, over } = e;
    if (!over || !exercise) return;

    const itemId = active.id as string;
    const catId = over.id as string;

    // Validate the drop target is actually a category
    const isCategory = exercise.categories.some((c) => c.id === catId);
    if (!isCategory) return;

    // Animate card exit then advance
    if (cardRef.current) {
      gsap.to(cardRef.current, {
        opacity: 0,
        scale: 0.75,
        y: 30,
        duration: 0.25,
        ease: "power2.in",
        onComplete: () => {
          setPlacements((prev) => ({ ...prev, [itemId]: catId }));
          setCurrentIndex((i) => i + 1);
        },
      });
    } else {
      setPlacements((prev) => ({ ...prev, [itemId]: catId }));
      setCurrentIndex((i) => i + 1);
    }
  };

  const handleCheck = () => {
    if (!exercise) return;

    const newResults: Record<string, boolean> = {};
    let correctCount = 0;

    shuffled.forEach((item) => {
      const placedCatId = placements[item.id];
      const isCorrect = placedCatId === item.correctCategoryId;
      newResults[item.id] = isCorrect;
      if (isCorrect) correctCount++;
    });

    setResults(newResults);
    setShowResults(true);

    // GSAP feedback animations per item
    setTimeout(() => {
      shuffled.forEach((item) => {
        const el = document.querySelector(`[data-item-id="${item.id}"]`);
        if (!el) return;
        if (newResults[item.id]) {
          gsap.fromTo(
            el,
            { scale: 1 },
            { scale: 1.06, duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out" }
          );
        } else {
          gsap.fromTo(
            el,
            { x: 0 },
            { x: 8, duration: 0.08, yoyo: true, repeat: 5, ease: "none" }
          );
        }
      });
    }, 100);

    // Store score immediately so the user can navigate when ready
    sessionStorage.setItem(
      `result_${exercise.id}`,
      JSON.stringify({ correct: correctCount, total: shuffled.length })
    );
  };

  const handleGoToResult = () => {
    if (!exercise) return;
    setLocation(`/result/${exercise.id}`);
  };

  const handleReset = () => {
    if (!exercise) return;
    const s = [...exercise.items].sort(() => Math.random() - 0.5);
    setShuffled(s);
    setPlacements({});
    setCurrentIndex(0);
    setShowResults(false);
    setResults({});
  };

  // ── Derived state ──────────────────────────────────────────────────────────
  const allPlaced = exercise ? currentIndex >= shuffled.length : false;
  const currentItem = !allPlaced ? shuffled[currentIndex] : null;
  const progress = exercise ? Math.min(currentIndex, shuffled.length) : 0;
  const total = shuffled.length;

  // itemId → correctCategoryId lookup (for wrong-answer badge)
  const correctCategoryOf: Record<string, string> = {};
  shuffled.forEach((item) => { correctCategoryOf[item.id] = item.correctCategoryId; });

  // ── Loading / error ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!exercise) {
    return (
      <div className="flex-1 flex items-center justify-center flex-col gap-4">
        <h2 className="text-2xl font-bold">Egzersiz bulunamadı</h2>
        <Button onClick={() => setLocation("/dashboard")}>Dashboard'a Dön</Button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-background min-h-0">
      {/* ── Header ── */}
      <div className="px-4 py-3 border-b bg-card shrink-0 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation("/dashboard")}
            className="text-muted-foreground shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <div className="min-w-0">
            <h1 className="font-bold text-base leading-tight truncate">{exercise.title}</h1>
            <p className="text-xs text-muted-foreground">
              {progress}/{total} terim
            </p>
          </div>
        </div>

        <div className="flex gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={handleReset} className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sıfırla</span>
          </Button>
          {allPlaced && !showResults && (
            <Button onClick={handleCheck} className="gap-1.5 font-bold shadow-md">
              <Check className="w-4 h-4" /> Kontrol Et
            </Button>
          )}
          {showResults && (
            <Button onClick={handleGoToResult} className="gap-1.5 font-bold shadow-md bg-emerald-600 hover:bg-emerald-700 text-white">
              Sonuçları Gör →
            </Button>
          )}
        </div>
      </div>

      {/* ── Progress bar ── */}
      <div className="h-1.5 bg-muted shrink-0">
        <motion.div
          className="h-full bg-primary rounded-full"
          animate={{ width: total > 0 ? `${(progress / total) * 100}%` : "0%" }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        />
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex-1 flex flex-col gap-6 p-4 overflow-auto min-h-0">
          {/* ── Current card zone ── */}
          <div className="shrink-0 flex flex-col items-center gap-3 pt-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              {allPlaced ? "Tüm terimler yerleştirildi" : "Uygun kategoriye sürükle"}
            </p>

            <div ref={cardRef} className="w-full flex justify-center">
              <AnimatePresence mode="wait">
                {currentItem ? (
                  <CurrentCard key={currentItem.id} item={currentItem} />
                ) : (
                  <motion.div
                    key="done"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center gap-3 py-6"
                  >
                    <div className="w-16 h-16 rounded-full bg-primary/10 border-2 border-primary flex items-center justify-center">
                      <Check className="w-8 h-8 text-primary" />
                    </div>
                    <p className="text-sm font-semibold text-muted-foreground">
                      Tüm terimler yerleştirildi
                    </p>
                    {!showResults && (
                      <Button onClick={handleCheck} size="lg" className="mt-1 font-bold px-8 shadow-lg">
                        <Check className="w-4 h-4 mr-2" /> Kontrol Et
                      </Button>
                    )}
                    {showResults && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Analizi tamamladıktan sonra sonuçları görebilirsin
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* ── Category columns ── */}
          <div className="flex-1 flex gap-3 min-h-[220px] overflow-x-auto pb-2">
            {exercise.categories.map((category) => {
              const catItems = shuffled.filter(
                (item) => placements[item.id] === category.id
              );
              return (
                <DroppableCategory
                  key={category.id}
                  category={category}
                  items={catItems}
                  showResults={showResults}
                  results={results}
                  allCategories={exercise.categories}
                  correctCategoryOf={correctCategoryOf}
                />
              );
            })}
          </div>
        </div>

        {/* DragOverlay */}
        <DragOverlay dropAnimation={{ duration: 180, easing: "ease" }}>
          {activeItem && (
            <div className="bg-primary text-primary-foreground rounded-2xl shadow-2xl px-8 py-5 font-bold text-base text-center max-w-xs rotate-2 scale-105 cursor-grabbing">
              {activeItem.text}
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
