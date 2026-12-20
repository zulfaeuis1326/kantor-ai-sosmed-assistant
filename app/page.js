import { isAuthed, isSetup } from "@/lib/auth";
import App from "@/components/App";
import Login from "@/components/Login";

export const dynamic = "force-dynamic";

// Halaman kantor hanya dirender untuk session yang valid. API juga dijaga sendiri (lib/auth guard).
export default async function Page() {
  if (!(await isAuthed())) return <Login setup={!isSetup()} />;
  return <App />;
}
