import { useState, type ChangeEvent, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  Bold,
  BookOpen,
  Eye,
  Heading2,
  ImagePlus,
  List,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { EmptyGlassCard } from "@/components/app/EmptyGlassCard";
import { RichText } from "@/components/app/RichText";
import { formatDateBR, slugify } from "@/lib/domain";
import { queryKeys, siteDataQueryOptions } from "@/lib/queries";
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_SIZE_BYTES } from "@/lib/schemas";
import { noindexMeta } from "@/lib/seo";
import { deleteRecord, saveRecord, uploadImage } from "@/lib/site.functions";
import type { Post, PostStatus } from "@/lib/types";

export const Route = createFileRoute("/painel/blog")({
  head: () => noindexMeta("Blog", "/painel/blog"),
  component: PainelBlogPage,
});

interface PostFormState {
  id?: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  category: string;
  cover_url: string;
  cover_preview_url: string;
  status: PostStatus;
  published_at: string | null;
}

function PainelBlogPage() {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(siteDataQueryOptions());

  const [modalOpen, setModalOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [form, setForm] = useState<PostFormState>({
    title: "",
    slug: "",
    summary: "",
    content: "",
    category: "",
    cover_url: "",
    cover_preview_url: "",
    status: "Rascunho",
    published_at: null,
  });

  const saveMutation = useMutation({
    mutationFn: (payload: PostFormState) =>
      saveRecord({
        data: {
          entity: "posts",
          data: {
            id: payload.id,
            title: payload.title,
            slug: payload.slug,
            summary: payload.summary,
            content: payload.content,
            category: payload.category,
            cover_url: payload.cover_url,
            status: payload.status,
            published_at: payload.published_at,
          },
        },
      }),
    onSuccess: () => {
      setModalOpen(false);
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.siteData });
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao salvar artigo.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteRecord({ data: { entity: "posts", id } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.siteData });
    },
  });

  const openCreate = () => {
    setErrorMsg(null);
    setPreviewMode(false);
    setSlugTouched(false);
    setForm({
      title: "",
      slug: "",
      summary: "",
      content: "",
      category: "",
      cover_url: "",
      cover_preview_url: "",
      status: "Rascunho",
      published_at: null,
    });
    setModalOpen(true);
  };

  const openEdit = (post: Post) => {
    setErrorMsg(null);
    setPreviewMode(false);
    setSlugTouched(true);
    setForm({
      id: post.id,
      title: post.title,
      slug: post.slug,
      summary: post.summary,
      content: post.content,
      category: post.category,
      cover_url: post.cover_url,
      cover_preview_url: post.cover_signed_url || "",
      status: post.status,
      published_at: post.published_at,
    });
    setModalOpen(true);
  };

  const insertFormat = (snippet: string) => {
    setForm((prev) => ({
      ...prev,
      content: prev.content ? `${prev.content}\n${snippet}` : snippet,
    }));
  };

  const handleCoverUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);

    if (
      !ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])
    ) {
      setErrorMsg("Envie apenas imagens nos formatos PNG, JPG ou WebP.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setErrorMsg("A imagem selecionada excede o limite de 5 MB.");
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(new Error("Falha ao ler arquivo local."));
        reader.readAsDataURL(file);
      });

      const uploaded = await uploadImage({
        data: {
          fileName: file.name,
          mimeType: file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number],
          base64Data: dataUrl,
        },
      });

      setForm((prev) => ({
        ...prev,
        cover_url: uploaded.storagePath,
        cover_preview_url: uploaded.signedUrl,
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao enviar imagem de capa.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    saveMutation.mutate({
      ...form,
      slug: form.slug || slugify(form.title),
    });
  };

  return (
    <div className="space-y-6">
      <header className="glass-surface flex flex-wrap items-center justify-between gap-4 rounded-[28px] px-6 py-6">
        <div>
          <span className="eyebrow-pill">GESTÃO EDITORIAL</span>
          <h1 className="mt-2.5 mb-1 text-2xl font-bold">Blog</h1>
          <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
            Escreva, pré-visualize e publique artigos com upload seguro de capas no storage privado.
          </p>
        </div>

        <button type="button" className="btn-primary" onClick={openCreate}>
          <Plus size={16} aria-hidden="true" />
          <span>Novo artigo</span>
        </button>
      </header>

      {data.posts.length === 0 ? (
        <EmptyGlassCard
          icon={<BookOpen size={24} />}
          title="Nenhum artigo cadastrado"
          description="Crie rascunhos ou publique artigos clínicos para compartilhar conhecimento na página do Blog."
          action={
            <button type="button" className="btn-primary" onClick={openCreate}>
              <Plus size={15} /> Escrever primeiro artigo
            </button>
          }
        />
      ) : (
        <div className="glass-table-wrap">
          <table className="glass-table">
            <thead>
              <tr>
                <th>Título</th>
                <th>Categoria</th>
                <th>Status</th>
                <th>Publicação</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {data.posts.map((post) => (
                <tr key={post.id}>
                  <td className="font-semibold">
                    <div>{post.title}</div>
                    <div className="text-xs font-normal" style={{ color: "var(--cafe-soft)" }}>
                      /blog/{post.slug}
                    </div>
                  </td>
                  <td>{post.category || "—"}</td>
                  <td>
                    <span
                      className={`status-badge ${post.status === "Publicado" ? "status-publicado" : "status-rascunho"}`}
                    >
                      {post.status}
                    </span>
                  </td>
                  <td>{post.published_at ? formatDateBR(post.published_at) : "—"}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="btn-glass px-3 py-1.5 text-xs"
                        onClick={() => openEdit(post)}
                      >
                        <Pencil size={13} /> Editar
                      </button>
                      <button
                        type="button"
                        className="btn-danger-soft px-3 py-1.5 text-xs"
                        onClick={() => deleteMutation.mutate(post.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen ? (
        <div
          className="glass-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div
            className="glass-modal-panel"
            style={{ width: "min(820px, 100%)" }}
            role="dialog"
            aria-modal="true"
          >
            <div className="glass-modal-header">
              <h2 className="m-0 text-lg font-bold">{form.id ? "Editar artigo" : "Novo artigo"}</h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar"
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="glass-modal-body">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="post-title" className="glass-label">
                    Título
                  </label>
                  <input
                    id="post-title"
                    className="glass-input"
                    value={form.title}
                    onChange={(e) => {
                      const nextTitle = e.target.value;
                      setForm((p) => ({
                        ...p,
                        title: nextTitle,
                        slug: slugTouched ? p.slug : slugify(nextTitle),
                      }));
                    }}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="post-slug" className="glass-label">
                    Slug (URL)
                  </label>
                  <input
                    id="post-slug"
                    className="glass-input"
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setForm((p) => ({ ...p, slug: slugify(e.target.value) }));
                    }}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="post-cat" className="glass-label">
                    Categoria
                  </label>
                  <input
                    id="post-cat"
                    className="glass-input"
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    placeholder="Ex.: Saúde Mental, Autoconhecimento"
                  />
                </div>
                <div>
                  <label htmlFor="post-status" className="glass-label">
                    Status
                  </label>
                  <select
                    id="post-status"
                    className="glass-select"
                    value={form.status}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, status: e.target.value as PostStatus }))
                    }
                  >
                    <option value="Rascunho">Rascunho</option>
                    <option value="Publicado">Publicado</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="post-summary" className="glass-label">
                  Resumo
                </label>
                <textarea
                  id="post-summary"
                  rows={2}
                  className="glass-textarea"
                  value={form.summary}
                  onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                />
              </div>

              <div>
                <span className="glass-label">
                  Imagem de capa (PNG, JPG ou WebP — máx. 5 MB · storage privado)
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="btn-glass cursor-pointer py-2 text-xs">
                    <ImagePlus size={15} />
                    <span>{uploading ? "Enviando imagem..." : "Enviar capa"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      disabled={uploading}
                      onChange={(e) => void handleCoverUpload(e)}
                    />
                  </label>
                  {form.cover_url ? (
                    <button
                      type="button"
                      className="btn-danger-soft text-xs"
                      onClick={() =>
                        setForm((p) => ({ ...p, cover_url: "", cover_preview_url: "" }))
                      }
                    >
                      Remover capa
                    </button>
                  ) : null}
                </div>
                {form.cover_preview_url ? (
                  <img
                    src={form.cover_preview_url}
                    alt="Prévia da capa"
                    className="mt-3 max-h-44 rounded-2xl object-cover"
                  />
                ) : null}
              </div>

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="post-content" className="glass-label m-0">
                    Conteúdo do artigo
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      className="filter-chip py-1 text-xs"
                      onClick={() => insertFormat("## Subtítulo")}
                    >
                      <Heading2 size={13} /> ##
                    </button>
                    <button
                      type="button"
                      className="filter-chip py-1 text-xs"
                      onClick={() => insertFormat("**texto em destaque**")}
                    >
                      <Bold size={13} /> **negrito**
                    </button>
                    <button
                      type="button"
                      className="filter-chip py-1 text-xs"
                      onClick={() => insertFormat("- Item da lista")}
                    >
                      <List size={13} /> - lista
                    </button>
                    <button
                      type="button"
                      className={`filter-chip py-1 text-xs ${previewMode ? "is-active" : ""}`}
                      onClick={() => setPreviewMode((p) => !p)}
                    >
                      <Eye size={13} /> {previewMode ? "Editar" : "Pré-visualizar"}
                    </button>
                  </div>
                </div>

                {previewMode ? (
                  <div className="rounded-2xl border border-white/75 bg-white/70 p-4">
                    <RichText content={form.content} />
                  </div>
                ) : (
                  <textarea
                    id="post-content"
                    rows={8}
                    className="glass-textarea"
                    value={form.content}
                    onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
                  />
                )}
              </div>

              {errorMsg ? (
                <p
                  role="alert"
                  className="m-0 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                  style={{ background: "var(--bordeaux-soft)", color: "var(--bordeaux)" }}
                >
                  {errorMsg}
                </p>
              ) : null}

              <div className="flex justify-end gap-2.5 pt-2">
                <button type="button" className="btn-glass" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={saveMutation.isPending || uploading}
                >
                  {saveMutation.isPending ? "Salvando..." : "Salvar artigo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
