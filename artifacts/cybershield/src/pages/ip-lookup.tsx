import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useLookupIp, getGetDashboardStatsQueryKey, getGetRecentThreatsQueryKey, getGetThreatBreakdownQueryKey, getGetHistoryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Globe, Search, ShieldAlert, MapPin, Building, Activity, Flag } from "lucide-react";
import { RiskBadge } from "@/components/ui/risk-badge";
import { Progress } from "@/components/ui/progress";

const formSchema = z.object({
  ip: z.string().ip({ version: "v4", message: "Invalid IPv4 address" }).or(z.string().ip({ version: "v6", message: "Invalid IPv6 address" })),
});

export default function IpLookup() {
  const queryClient = useQueryClient();
  const lookupIp = useLookupIp();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ip: "",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    lookupIp.mutate(
      { data: { ip: values.ip } },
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

  const result = lookupIp.data;
  
  // Map abuse score to risk level string for badge
  const getRiskLevel = (score: number | null | undefined, isAbusive: boolean | null | undefined) => {
    if (isAbusive) return "dangerous";
    if (!score) return "unknown";
    if (score > 50) return "high";
    if (score > 20) return "medium";
    return "low";
  };

  const riskLevel = result ? getRiskLevel(result.abuseScore, result.isAbusive) : "unknown";

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-mono font-bold tracking-tight text-primary uppercase flex items-center gap-3">
          <Globe className="h-8 w-8" />
          IP Intelligence
        </h1>
        <p className="text-muted-foreground font-mono text-sm">Geolocate IPs and check against global abuse databases.</p>
      </div>

      <Card className="border-border/50 bg-card/50 shadow-lg">
        <CardContent className="pt-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col sm:flex-row gap-4">
              <FormField
                control={form.control}
                name="ip"
                render={({ field }) => (
                  <FormItem className="flex-1 space-y-0">
                    <FormControl>
                      <div className="relative">
                        <Globe className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                        <Input 
                          placeholder="8.8.8.8" 
                          className="pl-10 font-mono bg-background border-border/50 h-12 text-lg focus-visible:ring-primary" 
                          {...field} 
                        />
                      </div>
                    </FormControl>
                    <FormMessage className="font-mono text-xs mt-1" />
                  </FormItem>
                )}
              />
              <Button type="submit" size="lg" disabled={lookupIp.isPending} className="font-mono tracking-wider w-full sm:w-auto">
                {lookupIp.isPending ? (
                  <span className="flex items-center gap-2"><div className="w-4 h-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" /> TRACING...</span>
                ) : (
                  <span className="flex items-center gap-2"><Search className="h-4 w-4" /> TRACE IP</span>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {lookupIp.isError && (
        <Card className="border-destructive bg-destructive/10">
          <CardContent className="pt-6 text-destructive flex items-center gap-2 font-mono">
            <ShieldAlert className="h-5 w-5" />
            Lookup failed. Ensure the IP is valid.
          </CardContent>
        </Card>
      )}

      {result && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* Main Info Card */}
          <Card className="md:col-span-2 border-border/50 bg-card/50">
            <CardHeader className="pb-4 border-b border-border/50">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Target IP</p>
                  <p className="font-mono text-2xl tracking-widest text-primary">{result.ip}</p>
                </div>
                <RiskBadge level={riskLevel} className="px-3 py-1 text-sm" />
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* Geolocation */}
                <div className="space-y-4">
                  <h3 className="font-mono text-sm uppercase text-muted-foreground flex items-center gap-2 border-b border-border/50 pb-2">
                    <MapPin className="h-4 w-4" /> Location
                  </h3>
                  <div className="space-y-3 font-mono text-sm">
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-muted-foreground">Country:</span>
                      <span className="col-span-2 text-foreground flex items-center gap-2">
                        {result.countryCode && <span className="text-xs px-1.5 py-0.5 bg-muted rounded">{result.countryCode}</span>}
                        {result.country || "Unknown"}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-muted-foreground">Region:</span>
                      <span className="col-span-2 text-foreground">{result.region || "Unknown"}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-muted-foreground">City:</span>
                      <span className="col-span-2 text-foreground">{result.city || "Unknown"}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-muted-foreground">Coordinates:</span>
                      <span className="col-span-2 text-foreground text-xs">{result.lat}, {result.lon}</span>
                    </div>
                  </div>
                </div>

                {/* Network */}
                <div className="space-y-4">
                  <h3 className="font-mono text-sm uppercase text-muted-foreground flex items-center gap-2 border-b border-border/50 pb-2">
                    <Building className="h-4 w-4" /> Network
                  </h3>
                  <div className="space-y-3 font-mono text-sm">
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-muted-foreground">ISP:</span>
                      <span className="col-span-2 text-foreground">{result.isp || "Unknown"}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-muted-foreground">Org:</span>
                      <span className="col-span-2 text-foreground">{result.org || "Unknown"}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-muted-foreground">ASN:</span>
                      <span className="col-span-2 text-primary">{result.asn || "Unknown"}</span>
                    </div>
                  </div>
                </div>
              </div>

            </CardContent>
          </Card>

          {/* Reputation Card */}
          <Card className={`md:col-span-1 border ${result.isAbusive ? 'border-destructive bg-destructive/5' : 'border-border/50 bg-card/50'}`}>
            <CardHeader>
              <CardTitle className="font-mono text-sm uppercase text-muted-foreground flex items-center gap-2">
                <Activity className="h-4 w-4" /> Reputation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              
              <div className="space-y-2">
                <div className="flex justify-between items-end">
                  <span className="font-mono text-xs text-muted-foreground uppercase">Abuse Score</span>
                  <span className={`font-mono text-3xl font-bold ${
                    (result.abuseScore || 0) > 50 ? 'text-destructive' : 'text-emerald-500'
                  }`}>
                    {result.abuseScore || 0}
                    <span className="text-sm text-muted-foreground font-normal">/100</span>
                  </span>
                </div>
                <Progress 
                  value={result.abuseScore || 0} 
                  className={`h-2 ${
                    (result.abuseScore || 0) > 50 
                      ? '[&>div]:bg-destructive' 
                      : (result.abuseScore || 0) > 20 
                        ? '[&>div]:bg-amber-500' 
                        : '[&>div]:bg-emerald-500'
                  }`} 
                />
              </div>

              <div className="pt-4 border-t border-border/30 space-y-4">
                <div className="flex items-center justify-between font-mono text-sm">
                  <span className="text-muted-foreground">Total Reports:</span>
                  <span className="text-foreground font-bold">{result.totalReports || 0}</span>
                </div>
                
                {result.isAbusive && (
                  <div className="p-3 rounded bg-destructive/10 border border-destructive/20 text-destructive font-mono text-xs flex items-start gap-2">
                    <Flag className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>This IP has been flagged for malicious activity in global databases.</span>
                  </div>
                )}
              </div>

            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
