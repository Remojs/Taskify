import { useState } from "react";
import { Button } from "@/shared/components/ui";
import { ArrowRight, CheckSquare } from "lucide-react";
import taskifyIcon from "@/assets/icon.png";

interface LaunchScreenProps {
  onLaunch: () => void;
}

export function LaunchScreen({ onLaunch }: LaunchScreenProps) {
  const [leaving, setLeaving] = useState(false);

  const handleLaunch = () => {
    setLeaving(true);
    setTimeout(onLaunch, 500);
  };

  return (
    <div
      className={`min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-4 transition-opacity duration-500 ${leaving ? "opacity-0" : "opacity-100"}`}
    >
      {/* Background grid decoration */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* Glow blobs */}
      <div className="absolute top-1/4 left-1/3 w-72 h-72 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/3 w-64 h-64 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Card / Box */}
      <div className="relative z-10 w-full max-w-sm animate-in fade-in zoom-in-95 duration-700">
        <div className="bg-slate-800/60 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-10 shadow-2xl shadow-black/40 flex flex-col items-center gap-8">
          {/* Logo */}
          <div className="relative">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-xl shadow-blue-500/30">
              <img src={taskifyIcon} alt="Taskify" className="w-13 h-13 object-contain" style={{ width: "52px", height: "52px" }} />
            </div>
            <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-slate-800 flex items-center justify-center">
              <CheckSquare className="w-3 h-3 text-white" />
            </div>
          </div>

          {/* Title */}
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-bold tracking-tight text-white">Taskify</h1>
            <p className="text-slate-400 text-sm leading-relaxed">
              Organiza tu día. Controla tus tareas.<br />Siempre al día.
            </p>
          </div>

          {/* Divider */}
          <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-600 to-transparent" />

          {/* Launch button */}
          <Button
            onClick={handleLaunch}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold py-3 rounded-xl shadow-lg shadow-blue-600/25 transition-all duration-200 hover:shadow-blue-500/40 hover:scale-[1.02] gap-2 text-base"
          >
            Lanzar app
            <ArrowRight className="w-4 h-4" />
          </Button>

          {/* Version tag */}
          <p className="text-slate-600 text-xs">v1.0 · Taskify</p>
        </div>
      </div>
    </div>
  );
}
