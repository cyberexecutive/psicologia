import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { DifferentialsSection } from "@/components/app/DifferentialsSection";
import { DIFFERENTIALS } from "@/lib/brand";

function renderDifferentialsInRouter() {
  const rootRoute = createRootRoute();
  const homeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => <DifferentialsSection />,
  });
  const bookingRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/agendamento",
    component: () => <div>Página de Agendamento</div>,
  });

  const router = createRouter({
    routeTree: rootRoute.addChildren([homeRoute, bookingRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });

  return render(<RouterProvider router={router} />);
}

describe("Diferenciais Interativos e Modais Liquid Glass", () => {
  it("renderiza os 4 cards clicáveis e abre o modal acessível via portal com textos completos e CTA /agendamento", async () => {
    const user = userEvent.setup();
    renderDifferentialsInRouter();

    const firstItem = DIFFERENTIALS[0]!;
    const firstCard = await screen.findByRole("button", {
      name: new RegExp(firstItem.title, "i"),
    });
    expect(screen.getAllByRole("button")).toHaveLength(4);

    await user.click(firstCard);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-labelledby");
    expect(dialog).toHaveAttribute("aria-describedby");
    expect(screen.getByText(firstItem.modalTitle)).toBeInTheDocument();
    expect(screen.getByText(firstItem.points[0]!)).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");

    const cta = screen.getByRole("link", { name: /agendar atendimento/i });
    expect(cta).toHaveAttribute("href", "/agendamento");

    // Fecha com tecla ESC e restaura o foco ao card acionador e o scroll do body
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(document.body.style.overflow).toBe("");
    expect(firstCard).toHaveFocus();
  });

  it("fecha o modal ao clicar no backdrop e mantém o foco preso via Tab/Shift+Tab enquanto aberto", async () => {
    const user = userEvent.setup();
    renderDifferentialsInRouter();

    const secondItem = DIFFERENTIALS[1]!;
    const secondCard = await screen.findByRole("button", {
      name: new RegExp(secondItem.title, "i"),
    });
    await user.click(secondCard);

    const closeTopBtn = screen.getByRole("button", { name: /fechar detalhes/i });
    const ctaLink = screen.getByRole("link", { name: /agendar atendimento/i });
    expect(closeTopBtn).toHaveFocus();

    // Shift+Tab no primeiro elemento foca o último elemento dentro do modal (CTA)
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(ctaLink).toHaveFocus();

    // Tab no último elemento volta para o primeiro elemento dentro do modal
    fireEvent.keyDown(document, { key: "Tab" });
    expect(closeTopBtn).toHaveFocus();

    // Clique no backdrop fecha o modal
    const backdrop = screen.getByTestId("differential-modal-backdrop");
    fireEvent.mouseDown(backdrop);

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(secondCard).toHaveFocus();
  });

  it("navega para /agendamento ao clicar no CTA do modal", async () => {
    const user = userEvent.setup();
    renderDifferentialsInRouter();

    const thirdItem = DIFFERENTIALS[2]!;
    const thirdCard = await screen.findByRole("button", {
      name: new RegExp(thirdItem.title, "i"),
    });
    await user.click(thirdCard);

    const cta = screen.getByRole("link", { name: /agendar atendimento/i });
    await user.click(cta);

    expect(await screen.findByText("Página de Agendamento")).toBeInTheDocument();
  });
});
