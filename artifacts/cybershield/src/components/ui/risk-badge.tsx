import { Badge } from "@/components/ui/badge";
import { AlertCircle, AlertTriangle, CheckCircle, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface RiskBadgeProps {
  level: string | null | undefined;
  className?: string;
}

export function RiskBadge({ level, className }: RiskBadgeProps) {
  const normalizedLevel = (level || "unknown").toLowerCase();
  
  let variant: "default" | "destructive" | "outline" | "secondary" = "outline";
  let Icon = HelpCircle;
  let colorClass = "text-muted-foreground border-muted";

  if (["safe", "low", "harmless"].includes(normalizedLevel)) {
    variant = "outline";
    Icon = CheckCircle;
    colorClass = "text-emerald-500 border-emerald-500/20 bg-emerald-500/10";
  } else if (["suspicious", "medium"].includes(normalizedLevel)) {
    variant = "outline";
    Icon = AlertTriangle;
    colorClass = "text-amber-500 border-amber-500/20 bg-amber-500/10";
  } else if (["dangerous", "high", "malicious"].includes(normalizedLevel)) {
    variant = "destructive";
    Icon = AlertCircle;
    colorClass = "text-red-500 border-red-500/20 bg-red-500/10";
  } else if (["pending"].includes(normalizedLevel)) {
    variant = "secondary";
    Icon = HelpCircle;
    colorClass = "text-blue-400 border-blue-400/20 bg-blue-400/10";
  }

  return (
    <Badge variant={variant} className={cn("font-mono uppercase text-xs gap-1 py-0.5 px-2", colorClass, className)}>
      <Icon className="w-3 h-3" />
      {normalizedLevel}
    </Badge>
  );
}
