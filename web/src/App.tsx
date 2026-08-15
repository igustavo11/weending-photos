import AdminView from "@/pages/admin";
import { GuestView } from "@/pages/guest";

export default function App() {
  const isAdmin = window.location.pathname.startsWith("/admin");
  return isAdmin ? <AdminView /> : <GuestView />;
}
