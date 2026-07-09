import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { useAuth } from "../hooks/useAuth";
import { getExercise, createExercise, updateExercise, Category, Item } from "../lib/exercises";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { v4 as uuidv4 } from "uuid";
import { Plus, Trash2, GripVertical, ChevronLeft, Save } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Editor() {
  const { id } = useParams<{ id?: string }>();
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categories, setCategories] = useState<Category[]>([
    { id: uuidv4(), label: "Kategori 1" },
    { id: uuidv4(), label: "Kategori 2" }
  ]);
  const [items, setItems] = useState<Item[]>([
    { id: uuidv4(), text: "", correctCategoryId: "" }
  ]);

  useEffect(() => {
    if (id && user) {
      getExercise(id)
        .then(data => {
          if (data) {
            if (data.userId !== user.uid) {
              toast({ title: "Hata", description: "Bu seti düzenleme yetkiniz yok", variant: "destructive" });
              setLocation("/dashboard");
              return;
            }
            setTitle(data.title);
            setDescription(data.description || "");
            setCategories(data.categories || []);
            setItems(data.items || []);
          } else {
            toast({ title: "Bulunamadı", description: "Egzersiz bulunamadı", variant: "destructive" });
            setLocation("/dashboard");
          }
        })
        .catch(() => {
          toast({ title: "Hata", description: "Egzersiz yüklenirken bir hata oluştu", variant: "destructive" });
          setLocation("/dashboard");
        })
        .finally(() => setLoading(false));
    }
  }, [id, user]);

  const addCategory = () => {
    if (categories.length >= 6) {
      toast({ title: "Limit aşıldı", description: "En fazla 6 kategori ekleyebilirsiniz." });
      return;
    }
    setCategories([...categories, { id: uuidv4(), label: `Kategori ${categories.length + 1}` }]);
  };

  const removeCategory = (catId: string) => {
    if (categories.length <= 2) {
      toast({ title: "Hata", description: "En az 2 kategori olmalıdır.", variant: "destructive" });
      return;
    }
    setCategories(categories.filter(c => c.id !== catId));
    // Remove items associated with this category
    setItems(items.filter(i => i.correctCategoryId !== catId));
  };

  const updateCategory = (catId: string, label: string) => {
    setCategories(categories.map(c => c.id === catId ? { ...c, label } : c));
  };

  const addItem = () => {
    setItems([...items, { id: uuidv4(), text: "", correctCategoryId: categories[0]?.id || "" }]);
  };

  const removeItem = (itemId: string) => {
    setItems(items.filter(i => i.id !== itemId));
  };

  const updateItem = (itemId: string, field: keyof Item, value: string) => {
    setItems(items.map(i => i.id === itemId ? { ...i, [field]: value } : i));
  };

  const handleSave = async () => {
    if (!title.trim()) {
      toast({ title: "Hata", description: "Başlık zorunludur.", variant: "destructive" });
      return;
    }
    
    // Validate empty labels/texts
    if (categories.some(c => !c.label.trim())) {
      toast({ title: "Hata", description: "Tüm kategorilerin bir adı olmalıdır.", variant: "destructive" });
      return;
    }

    const validItems = items.filter(i => i.text.trim() && i.correctCategoryId);
    if (validItems.length < 2) {
      toast({ title: "Hata", description: "En az 2 geçerli terim eklemelisiniz.", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const data = {
        title: title.trim(),
        description: description.trim(),
        categories,
        items: validItems
      };

      if (id) {
        await updateExercise(id, data);
        toast({ title: "Başarılı", description: "Set güncellendi." });
      } else {
        await createExercise(user!.uid, data);
        toast({ title: "Başarılı", description: "Yeni set oluşturuldu." });
      }
      setLocation("/dashboard");
    } catch (error) {
      toast({ title: "Hata", description: "Kaydedilirken hata oluştu.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="flex-1 flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
    </div>
  );

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <Button variant="ghost" onClick={() => setLocation("/dashboard")} className="gap-2 -ml-4 text-muted-foreground hover:text-foreground">
          <ChevronLeft className="w-5 h-5" /> Geri Dön
        </Button>
        <Button onClick={handleSave} disabled={saving} className="font-bold gap-2 hover-elevate px-6">
          <Save className="w-4 h-4" /> {saving ? "Kaydediliyor..." : "Kaydet"}
        </Button>
      </div>

      <div className="space-y-10 pb-20">
        {/* Basic Info */}
        <section className="bg-card border rounded-2xl p-6 shadow-sm">
          <h2 className="text-xl font-bold mb-6">Set Bilgileri</h2>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Başlık</Label>
              <Input 
                value={title} 
                onChange={e => setTitle(e.target.value)} 
                placeholder="Örn: Osmanlı Padişahları" 
                className="text-lg font-medium"
              />
            </div>
            <div className="space-y-2">
              <Label>Açıklama (İsteğe bağlı)</Label>
              <Textarea 
                value={description} 
                onChange={e => setDescription(e.target.value)} 
                placeholder="Bu setin amacı nedir?" 
                className="resize-none"
              />
            </div>
          </div>
        </section>

        {/* Categories */}
        <section className="bg-card border rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold">Kategoriler (Hedef Havuzlar)</h2>
              <p className="text-sm text-muted-foreground mt-1">Terimlerin sürükleneceği ana başlıklar (Min 2, Max 6)</p>
            </div>
            <Button variant="outline" size="sm" onClick={addCategory} disabled={categories.length >= 6} className="gap-2">
              <Plus className="w-4 h-4" /> Kategori Ekle
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AnimatePresence>
              {categories.map((cat, i) => (
                <motion.div 
                  key={cat.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="flex items-center gap-2 bg-background border rounded-lg p-2 focus-within:ring-2 ring-primary/50"
                >
                  <div className="px-2 text-muted-foreground/50 font-bold">{i+1}</div>
                  <Input 
                    value={cat.label} 
                    onChange={e => updateCategory(cat.id, e.target.value)}
                    className="border-0 shadow-none focus-visible:ring-0 px-0 font-medium"
                    placeholder="Kategori Adı"
                  />
                  <Button variant="ghost" size="icon" onClick={() => removeCategory(cat.id)} className="text-muted-foreground hover:text-destructive shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>

        {/* Items */}
        <section className="bg-card border rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold">Terimler (Sürüklenecek Kartlar)</h2>
              <p className="text-sm text-muted-foreground mt-1">Öğrencilerin doğru kategoriye yerleştireceği kavramlar</p>
            </div>
          </div>

          <div className="space-y-3 mb-6">
            <AnimatePresence>
              {items.map((item, i) => (
                <motion.div 
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex flex-col sm:flex-row gap-3 bg-background border rounded-xl p-3 items-start sm:items-center"
                >
                  <div className="hidden sm:flex px-2 text-muted-foreground/30 cursor-grab">
                    <GripVertical className="w-5 h-5" />
                  </div>
                  
                  <div className="flex-1 w-full">
                    <Input 
                      value={item.text} 
                      onChange={e => updateItem(item.id, 'text', e.target.value)}
                      placeholder="Terim veya Kavram"
                      className="font-medium bg-transparent border-muted-foreground/20"
                    />
                  </div>
                  
                  <div className="w-full sm:w-[200px] shrink-0">
                    <Select 
                      value={item.correctCategoryId} 
                      onValueChange={val => updateItem(item.id, 'correctCategoryId', val)}
                    >
                      <SelectTrigger className="w-full bg-transparent border-muted-foreground/20">
                        <SelectValue placeholder="Kategori Seç" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map(c => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.label || "İsimsiz"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Button variant="ghost" size="icon" onClick={() => removeItem(item.id)} className="text-muted-foreground hover:text-destructive shrink-0 self-end sm:self-auto">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <Button variant="outline" onClick={addItem} className="w-full border-dashed py-8 gap-2 text-muted-foreground hover:text-foreground hover:bg-muted/50">
            <Plus className="w-5 h-5" /> Yeni Terim Ekle
          </Button>
        </section>
      </div>
    </div>
  );
}
