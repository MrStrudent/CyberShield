import { useGetDashboardStats, useGetRecentThreats, useGetThreatBreakdown } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, Mail, Link as LinkIcon, Globe, Activity, AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { RiskBadge } from "@/components/ui/risk-badge";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading, error: statsError } = useGetDashboardStats();
  const { data: threats, isLoading: threatsLoading } = useGetRecentThreats();
  const { data: breakdown, isLoading: breakdownLoading } = useGetThreatBreakdown();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-mono font-bold tracking-tight text-primary uppercase">Command Center</h1>
        <p className="text-muted-foreground font-mono text-sm">Real-time threat intelligence overview.</p>
      </div>

      {statsError && (
        <Card className="border-destructive bg-destructive/10">
          <CardContent className="pt-6 text-destructive flex items-center gap-2 font-mono">
            <AlertTriangle className="h-5 w-5" />
            Failed to load tactical data. The API might be unreachable.
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Scans" value={stats?.totalScans} icon={Activity} loading={statsLoading} />
        <StatCard title="Email Breaches" value={stats?.emailBreaches} icon={Mail} loading={statsLoading} trend="danger" />
        <StatCard title="Malicious URLs" value={stats?.maliciousUrls} icon={LinkIcon} loading={statsLoading} trend="danger" />
        <StatCard title="Abusive IPs" value={stats?.abusiveIps} icon={Globe} loading={statsLoading} trend="danger" />
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Threat Breakdown Chart */}
        <Card className="col-span-1 lg:col-span-1 border-border/50 bg-card/50">
          <CardHeader>
            <CardTitle className="font-mono text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Threat Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {breakdownLoading ? (
                <Skeleton className="w-full h-full rounded-full" />
              ) : breakdown && breakdown.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {breakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color || '#00d4ff'} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '0.25rem', fontFamily: 'var(--app-font-mono)' }}
                      itemStyle={{ color: 'hsl(var(--foreground))' }}
                    />
                    <Legend wrapperStyle={{ fontFamily: 'var(--app-font-mono)', fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground font-mono text-sm">
                  No threat data available.
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Threats Feed */}
        <Card className="col-span-1 lg:col-span-2 border-border/50 bg-card/50">
          <CardHeader>
            <CardTitle className="font-mono text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Live Threat Feed
            </CardTitle>
          </CardHeader>
          <CardContent>
            {threatsLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : threats && threats.length > 0 ? (
              <div className="space-y-4">
                {threats.map((threat) => (
                  <div key={threat.id} className="flex items-center justify-between p-3 rounded bg-muted/30 border border-border/30 hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="p-2 rounded bg-background border border-border">
                        {threat.type === 'email' && <Mail className="h-4 w-4 text-primary" />}
                        {threat.type === 'url' && <LinkIcon className="h-4 w-4 text-primary" />}
                        {threat.type === 'ip' && <Globe className="h-4 w-4 text-primary" />}
                      </div>
                      <div className="flex flex-col overflow-hidden">
                        <span className="font-mono text-sm font-medium truncate max-w-[200px] sm:max-w-[300px]">{threat.query}</span>
                        <span className="font-mono text-xs text-muted-foreground">{format(new Date(threat.createdAt), 'HH:mm:ss · MMM dd')}</span>
                      </div>
                    </div>
                    <RiskBadge level={threat.riskLevel} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground font-mono text-sm border border-dashed border-border/50 rounded">
                No recent threats detected. Scanning systems standing by.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, loading, trend }: { title: string; value?: number; icon: any; loading: boolean; trend?: "danger" | "safe" }) {
  return (
    <Card className="border-border/50 bg-card/50 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-1 h-full bg-primary/20"></div>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wider">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-primary opacity-70" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <div className="text-3xl font-bold font-mono text-foreground">
            {value?.toLocaleString() || "0"}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
