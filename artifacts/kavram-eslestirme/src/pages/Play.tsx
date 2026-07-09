import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { getExercise, Exercise, Item, Category } from "../lib/exercises";
import { 
  DndContext, 
  DragOverlay, 
  closestCenter, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  DragStartEvent,
  DragEndEvent,
} from "@dnd-kit/core";
import { useDroppable, useDraggable } from "@dnd-kit/core";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Check, RefreshCw } from "lucide-react";
import gsap from "gsap";
import { motion, AnimatePresence } from "framer-motion";

// --- Subcomponents for DND ---

function DraggableItem({ item, placed }: { item: Item, placed?: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: item.id,
    data: { type: 'Item', item }
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`
        p-4 bg-card border rounded-xl shadow-sm cursor-grab select-none
        font-medium text-center transition-colors
        ${isDragging ? 'opacity-0' : 'opacity-100 hover:border-primary'}
        ${placed ? 'w-full text-sm p-3 border-dashed bg-background' : 'w-[200px] shrink-0'}
      `}
      style={{ touchAction: 'none' }}
    >
      {item.text}
    </div>
  );
}

function DroppableCategory({ category, items, checkMode, results }: { category: Category, items: Item[], checkMode: boolean, results: Record<string, boolean> }) {
  const { isOver, setNodeRef } = useDroppable({
    id: category.id,
    data: { type: 'Category', category }
  });

  return (
    <div
      ref={setNodeRef}
      className={`
        flex-1 min-w-[250px] bg-card/50 border-2 rounded-2xl p-4 flex flex-col
        transition-colors duration-200
        ${isOver ? 'border-primary bg-primary/5' : 'border-border'}
      `}
    >
      <h3 className="font-bold text-center mb-4 pb-4 border-b border-border text-lg">
        {category.label}
      </h3>
      <div className="flex-1 flex flex-col gap-3 min-h-[150px]">
        {items.map(item => (
          <div key={item.id} className="relative item-wrapper" data-item-id={item.id}>
            <DraggableItem item={item} placed />
            {checkMode && results[item.id] !== undefined && (
              <div className={`
                absolute -right-2 -top-2 w-6 h-6 rounded-full flex items-center justify-center text-white
                ${results[item.id] ? 'bg-green-500' : 'bg-red-500'}
              `}>
                {results[item.id] ? '✓' : '✗'}
              </div>
            )}
          </div>
        ))}
        {items.length === 0 && (
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm font-medium border-2 border-dashed border-border/50 rounded-xl">
            Sürükle
          </div>
        )}
      </div>
    </div>
  );
}

function PoolDroppable({ items }: { items: Item[] }) {
  const { isOver, setNodeRef } = useDroppable({
    id: 'pool',
    data: { type: 'Pool' }
  });

  return (
    <div 
      ref={setNodeRef}
      className={`
        w-full min-h-[120px] p-6 border-2 border-dashed rounded-2xl flex flex-wrap gap-4 items-center justify-center
        transition-colors
        ${isOver ? 'border-primary bg-primary/5' : 'border-border bg-card/30'}
      `}
    >
      <AnimatePresence>
        {items.map((item, i) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
          >
            <DraggableItem item={item} />
          </motion.div>
        ))}
      </AnimatePresence>
      {items.length === 0 && (
        <span className="text-muted-foreground font-medium">Tüm terimler yerleştirildi</span>
      )}
    </div>
  );
}

// --- Main Page ---

export default function Play() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [activeItem, setActiveItem] = useState<Item | null>(null);
  const [placements, setPlacements] = useState<Record<string, string>>({}); // itemId -> categoryId
  
  const [checkMode, setCheckMode] = useState(false);
  const [results, setResults] = useState<Record<string, boolean>>({}); // itemId -> true/false

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  );

  useEffect(() => {
    if (id) {
      getExercise(id).then(data => {
        if (data) {
          // Shuffle items for the pool initially
          const shuffledItems = [...data.items].sort(() => Math.random() - 0.5);
          setExercise({ ...data, items: shuffledItems });
        }
        setLoading(false);
      });
    }
  }, [id]);

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    setActiveItem(active.data.current?.item);
    setCheckMode(false); // Reset check mode if user drags again
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveItem(null);

    if (!over) return;

    const itemId = active.id as string;
    const dropId = over.id as string;

    setPlacements(prev => {
      const newPlacements = { ...prev };
      if (dropId === 'pool') {
        delete newPlacements[itemId];
      } else {
        newPlacements[itemId] = dropId;
      }
      return newPlacements;
    });
  };

  const handleCheck = () => {
    if (!exercise) return;
    
    const newResults: Record<string, boolean> = {};
    let correctCount = 0;
    
    exercise.items.forEach(item => {
      const placedCatId = placements[item.id];
      const isCorrect = placedCatId === item.correctCategoryId;
      newResults[item.id] = isCorrect;
      if (isCorrect) correctCount++;
    });
    
    setResults(newResults);
    setCheckMode(true);

    // GSAP Animations
    setTimeout(() => {
      exercise.items.forEach(item => {
        const isCorrect = newResults[item.id];
        const el = document.querySelector(`[data-item-id="${item.id}"]`);
        if (el) {
          if (isCorrect) {
            gsap.fromTo(el, 
              { scale: 1, boxShadow: '0 0 0 rgba(34,197,94,0)' }, 
              { scale: 1.05, boxShadow: '0 0 20px rgba(34,197,94,0.5)', duration: 0.3, yoyo: true, repeat: 1, ease: "power2.out" }
            );
          } else {
            gsap.fromTo(el,
              { x: -5 },
              { x: 5, duration: 0.1, yoyo: true, repeat: 5, ease: "none" }
            );
          }
        }
      });
    }, 50);

    // If all placed and all correct, or user wants to finish -> route to result
    const isAllPlaced = exercise.items.every(item => placements[item.id]);
    
    if (isAllPlaced) {
      setTimeout(() => {
        // Save to sessionStorage to pass to result page
        sessionStorage.setItem(`result_${exercise.id}`, JSON.stringify({
          correct: correctCount,
          total: exercise.items.length
        }));
        setLocation(`/result/${exercise.id}`);
      }, 1500);
    }
  };

  const handleReset = () => {
    setPlacements({});
    setCheckMode(false);
    setResults({});
  };

  if (loading) return (
    <div className="flex-1 flex items-center justify-center bg-background">
      <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
    </div>
  );

  if (!exercise) return (
    <div className="flex-1 flex items-center justify-center flex-col gap-4">
      <h2 className="text-2xl font-bold">Egzersiz bulunamadı</h2>
      <Button onClick={() => setLocation("/dashboard")}>Dashboard'a Dön</Button>
    </div>
  );

  const poolItems = exercise.items.filter(item => !placements[item.id]);
  const allPlaced = poolItems.length === 0;

  return (
    <div className="flex-1 flex flex-col bg-background/50 h-[calc(100vh-64px)] overflow-hidden">
      {/* Header */}
      <div className="px-4 py-4 border-b bg-card shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/dashboard")} className="text-muted-foreground">
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="font-bold text-lg leading-tight">{exercise.title}</h1>
            <p className="text-xs text-muted-foreground">{exercise.items.length} Terim</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleReset} className="gap-2 hidden sm:flex">
            <RefreshCw className="w-4 h-4" /> Sıfırla
          </Button>
          <Button 
            onClick={handleCheck} 
            disabled={checkMode && allPlaced} 
            className={`gap-2 font-bold px-6 shadow-md transition-all ${allPlaced ? 'bg-green-600 hover:bg-green-700 text-white' : ''}`}
          >
            <Check className="w-4 h-4" /> {allPlaced ? "Sonucu Gör" : "Kontrol Et"}
          </Button>
        </div>
      </div>

      <DndContext 
        sensors={sensors} 
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex-1 overflow-auto flex flex-col p-4 gap-6">
          
          {/* Pool Section */}
          <div className="shrink-0 max-w-5xl mx-auto w-full">
            <div className="mb-2 font-medium text-sm text-muted-foreground flex justify-between">
              <span>Havuz ({poolItems.length})</span>
              <span>Kalan terimleri aşağıdaki uygun kategorilere sürükleyin</span>
            </div>
            <PoolDroppable items={poolItems} />
          </div>

          {/* Categories Section */}
          <div className="flex-1 overflow-x-auto pb-4">
            <div className="flex gap-4 h-full min-h-[300px] w-max mx-auto px-4">
              {exercise.categories.map(category => {
                const categoryItems = exercise.items.filter(item => placements[item.id] === category.id);
                return (
                  <DroppableCategory 
                    key={category.id} 
                    category={category} 
                    items={categoryItems} 
                    checkMode={checkMode}
                    results={results}
                  />
                );
              })}
            </div>
          </div>

        </div>

        <DragOverlay dropAnimation={{ duration: 200, easing: 'ease' }}>
          {activeItem ? (
            <div className="p-4 bg-primary text-primary-foreground border-primary rounded-xl shadow-xl font-bold w-[200px] text-center scale-105 rotate-2 cursor-grabbing">
              {activeItem.text}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
