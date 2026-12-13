
document.getElementById("google-login").addEventListener("click", async () => {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: "https://anonymousglobalchat.vercel.app/"
    }
  });

  if (error) {
    alert(error.message);
  }
});
