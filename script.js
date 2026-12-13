

const SUPABASE_URL = "https://wsbxreewimndrdppnvuj.supabase.co";
const SUPABASE_KEY = "sb_publishable_BF8pGlewrYwnt3O6F41dNA_vf69ztnX";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

document.addEventListener("DOMContentLoaded", () => {
  const button = document.getElementById("google-login");

  if (!button) {
    console.error("Google login button not found!");
    return;
  }

  button.addEventListener("click", async () => {
    console.log("Google button clicked!");

    button.disabled = true;

    try {
      const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: "https://dangchat.vercel.app/"
        }
      });

      if (error) {
        alert("Login failed: " + error.message);
        button.disabled = false;
      }
    } catch (error) {
      alert("Something went wrong: " + error.message);
      button.disabled = false;
    }
  });
});
