import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAnalyzeUrl, getGetDashboardStatsQueryKey, getGetRecentThreatsQueryKey, getGetThreatBreakdownQueryKey, getGetHistoryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { LinkIcon, Search, ShieldAlert, Activity, CheckCircle2, AlertTriangle, Bug } from "lucide-react";
import { RiskBadge } from "@/components/ui/risk-badge";
import { Progress } from "@/components/ui/progress";

const formSchema = z.object({
  url: z.string().url("Invalid URL format. Must include http:// or https://"),
});

export default function UrlAnalyzer() {
  const queryClient = useQueryClient();
  const analyzeUrl = useAnalyzeUrl();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      url: "",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    analyzeUrl.mutate(
      { data: { url: values.url } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetRecentThreatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetThreatBreakdownQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetHistoryQueryKey() });
        },
      }
    );
  }

  const result = analyzeUrl.data;

  // Calculate malicious percentage for progress bar
  const maliciousPercent = result?.totalEngines && result?.maliciousCount 
    ? (result.maliciousCount / result.totalEngines) * 100 
    : 0;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-mono font-bold tracking-tight text-primary uppercase flex items-center gap-3">
          <LinkIcon className="h-8 w-8" />
          URL Analyzer
        </h1>
        <p className="text-muted-foreground font-mono text-sm">Scan URLs for malware, phishing, and suspicious activity across multiple engines.</p>
      </div>

      <Card className="border-border/50 bg-card/50 shadow-lg">
        <CardContent className="pt-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col sm:flex-row gap-4">
              <FormField
                control={form.control}
                name="url"
                render={({ field }) => (
                  <FormItem className="flex-1 space-y-0">
                    <FormControl>
                      <div className="relative">
                        <LinkIcon className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                        <Input 
                          placeholder="https://suspicious-site.com" 
                          className="pl-10 font-mono bg-background border-border/50 h-12 text-lg focus-visible:ring-primary" 
                          {...field} 
                        />
                      </div>
                    </FormControl>
                    <FormMessage className="font-mono text-xs mt-1" />
                  </FormItem>
                )}
              />
              <Button type="submit" size="lg" disabled={analyzeUrl.isPending} className="font-mono tracking-wider w-full sm:w-auto">
                {analyzeUrl.isPending ? (
                  <span className="flex items-center gap-2"><div className="w-4 h-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" /> ANALYZING...</span>
                ) : (
                  <span className="flex items-center gap-2"><Search className="h-4 w-4" /> INITIATE SCAN</span>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {analyzeUrl.isError && (
        <Card className="border-destructive bg-destructive/10">
          <CardContent className="pt-6 text-destructive flex items-center gap-2 font-mono">
            <ShieldAlert className="h-5 w-5" />
            Analysis failed. Ensure the URL is accessible and valid.
          </CardContent>
        </Card>
      )}

      {result && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <Card className={`border ${result.riskLevel === 'high' ? 'border-destructive bg-destructive/5' : 'border-border/50 bg-card/50'}`}>
            <CardHeader className="pb-4 border-b border-border/50">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1 overflow-hidden">
                  <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Target URL</p>
                  <p className="font-mono text-lg truncate max-w-full" title={result.url}>{result.url}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <RiskBadge level={result.riskLevel} className="px-3 py-1 text-sm" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-8">
              
              {/* Stats Row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-mono text-muted-foreground uppercase">Engines</p>
                  <p className="text-2xl font-mono font-bold">{result.totalEngines || 0}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-mono text-muted-foreground uppercase text-destructive">Malicious</p>
                  <p className="text-2xl font-mono font-bold text-destructive">{result.maliciousCount || 0}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-mono text-amber-500 uppercase">Suspicious</p>
                  <p className="text-2xl font-mono font-bold text-amber-500">{result.suspiciousCount || 0}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-mono text-emerald-500 uppercase">Harmless</p>
                  <p className="text-2xl font-mono font-bold text-emerald-500">{result.harmlessCount || 0}</p>
                </div>
              </div>

              {/* Progress Bar */}
              {result.totalEngines && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-muted-foreground uppercase">Detection Ratio</span>
                    <span className={maliciousPercent > 0 ? "text-destructive" : "text-emerald-500"}>
                      {maliciousPercent.toFixed(1)}%
                    </span>
                  </div>
                  <Progress value={maliciousPercent} className={`h-2 ${maliciousPercent > 0 ? '[&>div]:bg-destructive' : '[&>div]:bg-emerald-500'}`} />
                </div>
              )}

              {/* Detected Engines List */}
              {result.detectedEngines && result.detectedEngines.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-border/30">
                  <h3 className="font-mono text-sm uppercase tracking-wider text-destructive flex items-center gap-2">
                    <Bug className="h-4 w-4" />
                    Engines Flagging Malicious
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {result.detectedEngines.map((engine, i) => (
                      <div key={i} className="px-3 py-1 rounded bg-destructive/10 border border-destructive/20 text-destructive font-mono text-xs">
                        {engine}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {result.status === 'safe' && (!result.detectedEngines || result.detectedEngines.length === 0) && (
                <div className="pt-4 border-t border-border/30 flex items-center gap-2 text-emerald-500 font-mono text-sm">
                  <CheckCircle2 className="h-4 w-4" />
                  All security engines report this URL as clean.
                </div>
              )}

            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
