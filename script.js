
const SUPABASE_URL = "https://wsbxreewimndrdppnvuj.supabase.co";
const SUPABASE_KEY = "sb_publishable_BF8pGlewrYwnt3O6F41dNA_vf69ztnX";

const supabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

document.getElementById("google-login").addEventListener("click", async () => {

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: "https://dangchat.vercel.app/"
    }
  });

  if (error) {
    alert("Login failed: " + error.message);
  }

});
