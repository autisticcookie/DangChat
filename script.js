
document.getElementById("google-login").addEventListener("click", async () => {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: "https://dangchat.vercel.app/"
    }
  });

  if (error) {
    alert("Google login failed: " + error.message);
  }
});
