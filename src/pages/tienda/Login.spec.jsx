/**
 * Pruebas del login.
 *
 * RENDERIZADO CONDICIONAL: el mensaje de error del correo existe solo cuando
 * hay un error. Antes de enviar no se muestra; con un dominio no permitido,
 * aparece, y la API ni siquiera se llama.
 *
 * INTEGRACION CON LA SESION: con datos validos se llama a iniciarSesion; si
 * el servidor rechaza las credenciales, su mensaje aparece en pantalla.
 */

import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { NotificacionProvider } from "../../context/NotificacionContext.jsx";
import { SesionContext } from "../../context/SesionContext.jsx";
import { ErrorApi } from "../../services/api.js";
import Login from "./Login.jsx";

function renderizarLogin(iniciarSesion) {
  render(
    <MemoryRouter>
      <SesionContext.Provider value={{ usuario: null, iniciarSesion, puede: () => false }}>
        <NotificacionProvider>
          <Login />
        </NotificacionProvider>
      </SesionContext.Provider>
    </MemoryRouter>
  );
}

function completar(correo, contrasena) {
  fireEvent.change(screen.getByLabelText(/correo/i), { target: { value: correo } });
  fireEvent.change(screen.getByLabelText(/contrasena/i), { target: { value: contrasena } });
  fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
}

describe("Login", () => {
  it("muestra el error del correo solo cuando el correo no es valido", () => {
    const iniciarSesion = jasmine.createSpy("iniciarSesion");
    renderizarLogin(iniciarSesion);
    const mensaje = /dominio no esta permitido/i;

    // Sin error: el mensaje no esta en la pagina.
    expect(screen.queryByText(mensaje)).toBeNull();

    completar("ana@hotmail.com", "1234");

    // Con error: el mensaje aparece y no se consulta al servidor.
    expect(screen.getByText(mensaje)).toBeTruthy();
    expect(iniciarSesion).not.toHaveBeenCalled();
  });

  it("muestra el mensaje del servidor cuando rechaza las credenciales", async () => {
    const iniciarSesion = jasmine.createSpy("iniciarSesion")
      .and.returnValue(Promise.reject(new ErrorApi(401, "Correo o contrasena incorrectos.")));
    renderizarLogin(iniciarSesion);

    completar("camila.rojas@profesor.duoc.cl", "otra");

    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Correo o contrasena incorrectos."));
    expect(iniciarSesion).toHaveBeenCalledWith("camila.rojas@profesor.duoc.cl", "otra");
  });
});
