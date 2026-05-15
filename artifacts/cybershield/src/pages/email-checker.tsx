import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCheckEmailBreach, getGetDashboardStatsQueryKey, getGetRecentThreatsQueryKey, getGetThreatBreakdownQueryKey, getGetHistoryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Mail, Search, ShieldAlert, ShieldCheck, Database, Calendar } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

const formSchema = z.object({
  email: z.string().email("Invalid email format"),
});

export default function EmailChecker() {
  const queryClient = useQueryClient();
  const checkEmail = useCheckEmailBreach();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    checkEmail.mutate(
      { data: { email: values.email } },
      {
        onSuccess: () => {
          // Invalidate dashboard and history queries
          queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetRecentThreatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetThreatBreakdownQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetHistoryQueryKey() });
        },
      }
    );
  }

  const result = checkEmail.data;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-mono font-bold tracking-tight text-primary uppercase flex items-center gap-3">
          <Mail className="h-8 w-8" />
          Email Breach Checker
        </h1>
        <p className="text-muted-foreground font-mono text-sm">Scan dark web databases and public leaks for compromised credentials.</p>
      </div>

      <Card className="border-border/50 bg-card/50 shadow-lg">
        <CardContent className="pt-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex gap-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem className="flex-1 space-y-0">
                    <FormControl>
                      <div className="relative">
                        <Mail className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                        <Input 
                          placeholder="target@company.com" 
                          className="pl-10 font-mono bg-background border-border/50 h-12 text-lg focus-visible:ring-primary" 
                          {...field} 
                        />
                      </div>
                    </FormControl>
                    <FormMessage className="font-mono text-xs mt-1" />
                  </FormItem>
                )}
              />
              <Button type="submit" size="lg" disabled={checkEmail.isPending} className="font-mono tracking-wider">
                {checkEmail.isPending ? (
                  <span className="flex items-center gap-2"><div className="w-4 h-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" /> SCANNING...</span>
                ) : (
                  <span className="flex items-center gap-2"><Search className="h-4 w-4" /> INITIATE SCAN</span>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {checkEmail.isError && (
        <Card className="border-destructive bg-destructive/10">
          <CardContent className="pt-6 text-destructive flex items-center gap-2 font-mono">
            <ShieldAlert className="h-5 w-5" />
            Scan failed. The target server may be unreachable.
          </CardContent>
        </Card>
      )}

      {result && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <Card className={`border ${result.breached ? 'border-destructive bg-destructive/5' : 'border-emerald-500/30 bg-emerald-500/5'}`}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between">
                <span className="font-mono text-lg">{result.email}</span>
                {result.breached ? (
                  <Badge variant="destructive" className="font-mono uppercase px-3 py-1 text-sm bg-destructive text-destructive-foreground">
                    <ShieldAlert className="w-4 h-4 mr-2" /> COMPROMISED
                  </Badge>
                ) : (
                  <Badge variant="outline" className="font-mono uppercase px-3 py-1 text-sm text-emerald-500 border-emerald-500 bg-emerald-500/10">
                    <ShieldCheck className="w-4 h-4 mr-2" /> SECURE
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {result.breached ? (
                <p className="font-mono text-destructive text-sm">Target email found in {result.breachCount} data breaches.</p>
              ) : (
                <p className="font-mono text-emerald-500/80 text-sm">No compromised data found in known databases.</p>
              )}
            </CardContent>
          </Card>

          {result.breaches && result.breaches.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {result.breaches.map((breach, idx) => (
                <Card key={idx} className="border-border/30 bg-card/30 hover:bg-card/50 transition-colors">
                  <CardHeader className="pb-2 flex flex-row justify-between items-start space-y-0">
                    <div>
                      <CardTitle className="font-mono text-base text-foreground">{breach.name}</CardTitle>
                      <CardDescription className="font-mono text-xs mt-1 text-primary">{breach.domain}</CardDescription>
                    </div>
                    {breach.pwnCount && (
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        {breach.pwnCount.toLocaleString()} affected
                      </Badge>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center text-xs font-mono text-muted-foreground gap-2">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(breach.breachDate), 'MMMM dd, yyyy')}
                    </div>
                    
                    {breach.description && (
                      <p className="text-sm text-muted-foreground/80 line-clamp-3 leading-relaxed" dangerouslySetInnerHTML={{ __html: breach.description }} />
                    )}

                    {breach.dataClasses && breach.dataClasses.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-xs font-mono text-muted-foreground flex items-center gap-1 uppercase tracking-wider">
                          <Database className="h-3 w-3" /> Compromised Data
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {breach.dataClasses.map((cls, cIdx) => (
                            <Badge key={cIdx} variant="outline" className="font-mono text-[10px] bg-background border-border text-foreground/70">
                              {cls}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
