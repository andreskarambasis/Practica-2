// Nombres: Andrés Karambasis y Rodrigo Nistál

// Punto de entrada: importa la aplicación y abre el puerto.
// Todo lo demás está en app.js.
const app = require("./app");

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`American Style API en http://localhost:${PORT}`);
});
