import { useGetHistory, useClearHistory, useDeleteHistoryEntry, getGetHistoryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { RiskBadge } from "@/components/ui/risk-badge";
import { format } from "date-fns";
import { History, Trash2, Mail, LinkIcon, Globe, AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { toast } from "sonner";

export default function HistoryPage() {
  const queryClient = useQueryClient();
  const { data: history, isLoading, error } = useGetHistory();
  const clearHistory = useClearHistory();
  const deleteEntry = useDeleteHistoryEntry();

  const handleClearHistory = () => {
    clearHistory.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetHistoryQueryKey() });
        toast.success("Query history cleared successfully");
      },
      onError: () => {
        toast.error("Failed to clear history");
      }
    });
  };

  const handleDeleteEntry = (id: number) => {
    deleteEntry.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetHistoryQueryKey() });
          toast.success("Entry removed");
        },
      }
    );
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'email': return <Mail className="h-4 w-4" />;
      case 'url': return <LinkIcon className="h-4 w-4" />;
      case 'ip': return <Globe className="h-4 w-4" />;
      default: return <History className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-mono font-bold tracking-tight text-primary uppercase flex items-center gap-3">
            <History className="h-8 w-8" />
            Query Log
          </h1>
          <p className="text-muted-foreground font-mono text-sm">Historical record of all target investigations.</p>
        </div>

        {history && history.length > 0 && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="font-mono uppercase tracking-wider">
                <Trash2 className="h-4 w-4 mr-2" /> Purge Log
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-card border-border font-sans">
              <AlertDialogHeader>
                <AlertDialogTitle className="font-mono">Purge Query Log?</AlertDialogTitle>
                <AlertDialogDescription className="font-mono text-sm">
                  This action cannot be undone. This will permanently delete all records of previous threat investigations from the local database.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="font-mono">CANCEL</AlertDialogCancel>
                <AlertDialogAction onClick={handleClearHistory} className="font-mono bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  CONFIRM PURGE
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      {error && (
        <Card className="border-destructive bg-destructive/10">
          <CardContent className="pt-6 text-destructive flex items-center gap-2 font-mono">
            <AlertTriangle className="h-5 w-5" />
            Failed to retrieve history logs.
          </CardContent>
        </Card>
      )}

      <Card className="border-border/50 bg-card/50 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="border-border/50 hover:bg-transparent">
                <TableHead className="font-mono uppercase text-xs text-muted-foreground w-[120px]">Timestamp</TableHead>
                <TableHead className="font-mono uppercase text-xs text-muted-foreground w-[100px]">Type</TableHead>
                <TableHead className="font-mono uppercase text-xs text-muted-foreground min-w-[200px]">Target Query</TableHead>
                <TableHead className="font-mono uppercase text-xs text-muted-foreground w-[120px]">Risk Level</TableHead>
                <TableHead className="font-mono uppercase text-xs text-muted-foreground w-[80px] text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i} className="border-border/50">
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto rounded" /></TableCell>
                  </TableRow>
                ))
              ) : history && history.length > 0 ? (
                history.map((entry) => (
                  <TableRow key={entry.id} className="border-border/50 hover:bg-muted/20">
                    <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                      {format(new Date(entry.createdAt), 'yy/MM/dd HH:mm')}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 font-mono text-xs text-primary uppercase bg-primary/10 w-fit px-2 py-1 rounded">
                        {getTypeIcon(entry.type)}
                        {entry.type}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm max-w-[200px] truncate" title={entry.query}>
                      {entry.query}
                    </TableCell>
                    <TableCell>
                      <RiskBadge level={entry.riskLevel} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleDeleteEntry(entry.id)}
                        disabled={deleteEntry.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground font-mono text-sm border-none">
                    No investigation history found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
