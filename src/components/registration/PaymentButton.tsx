import { Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PaymentButton({ loading }: { loading: boolean }) {
  return (
    <Button type="submit" size="lg" className="w-full" disabled={loading}>
      {loading ? (<><Loader2 className="animate-spin" size={18} /> Processing…</>) : (<><Lock size={16} />  REGISTER</>)}
    </Button>
  );
}
