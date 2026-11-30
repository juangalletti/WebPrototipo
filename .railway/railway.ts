// Configuracion del servicio en Railway (Infrastructure as Code; reemplaza a railway.json).
// Railway NO lee este archivo en cada deploy: los cambios se aplican a mano con
//   npm install --no-save railway   y despues   railway config plan  /  railway config apply
// Las variables (claves, DATABASE_URL, etc.) se manejan en el panel de Railway, no aca.
import { defineRailway, github, project, service } from "railway/iac";
// This repository manages only its own resources in the environment. Other
// repositories export their own partial name.
// See https://docs.railway.com/infrastructure-as-code#multi-repo-projects
export const partial = "web";
export default defineRailway(() => {
  const web = service("web", {
    source: github("juangalletti/WebPrototipo", { branch: "main", checkSuites: false }),
    build: { buildEnvironment: "V3", builder: "RAILPACK" },
    start: "npm start",
    healthcheck: "/salud",
    healthcheckTimeout: 60,
    replicas: { "iad": 1 },
  });

  return project("contador-web", {
    variables: { managed: false },
    resources: [web],
  });
});
