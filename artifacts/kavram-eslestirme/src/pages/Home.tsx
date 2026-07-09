import { Link } from "wouter";
import { useAuth } from "../hooks/useAuth";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { ArrowRight, BrainCircuit, Library, Sparkles } from "lucide-react";

export default function Home() {
  const { user, loading } = useAuth();

  return (
    <div className="flex-1 flex flex-col items-center">
      {/* Hero Section */}
      <section className="w-full max-w-5xl mx-auto px-4 py-20 md:py-32 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary mb-6"
        >
          <Sparkles className="w-4 h-4" />
          <span className="text-sm font-semibold tracking-wide">Öğrenmeyi Oyunlaştırın</span>
        </motion.div>
        
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-foreground max-w-4xl"
        >
          Kavramları Eşleştir, <br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/60">
            Bilgini Kalıcı Kıl
          </span>
        </motion.h1>
        
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl"
        >
          Tarih, biyoloji, KPSS veya herhangi bir alan... Kendi çalışma setlerini oluştur, 
          sürükle-bırak yöntemiyle oynayarak öğren. Sıkıcı ezberlere son.
        </motion.p>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-10 flex flex-col sm:flex-row items-center gap-4"
        >
          {loading ? (
            <div className="w-32 h-12 bg-muted rounded-xl animate-pulse" />
          ) : user ? (
            <Link href="/dashboard">
              <Button size="lg" className="h-14 px-8 text-lg font-bold rounded-xl gap-2 hover-elevate">
                Dashboard'a Git <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
          ) : (
            <>
              <Link href="/register">
                <Button size="lg" className="h-14 px-8 text-lg font-bold rounded-xl gap-2 hover-elevate">
                  Hemen Başla <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline" className="h-14 px-8 text-lg font-bold rounded-xl bg-background/50 backdrop-blur">
                  Giriş Yap
                </Button>
              </Link>
            </>
          )}
        </motion.div>
      </section>

      {/* Features */}
      <section className="w-full bg-card/50 border-y py-20">
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-12">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="flex gap-4"
          >
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
              <Library className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h3 className="text-xl font-bold mb-2">Kendi İçeriğini Üret</h3>
              <p className="text-muted-foreground leading-relaxed">
                Herhangi bir konudaki kavramları ve kategorileri sisteme gir. 
                Sana özel öğrenme kartların saniyeler içinde hazır olsun.
              </p>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="flex gap-4"
          >
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
              <BrainCircuit className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h3 className="text-xl font-bold mb-2">Sürükle, Bırak, Öğren</h3>
              <p className="text-muted-foreground leading-relaxed">
                Akıcı ve tatmin edici etkileşimlerle terimleri doğru kategorilere yerleştir.
                Anında geri bildirim ile hatalarını gör ve düzelt.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full py-8 text-center text-sm text-muted-foreground mt-auto">
        Kavram Eşleştirme Platformu &copy; {new Date().getFullYear()}
      </footer>
    </div>
  );
}
