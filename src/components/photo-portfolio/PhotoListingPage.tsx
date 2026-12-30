import {
	isAuthed,
	type Photo,
	photoUrlForId,
	TanstackProvider,
	useModifyPhoto,
	useRollById,
	useRollOrCategoryPhotos,
} from "./data.tsx";
import { createMemo, createSignal } from "solid-js";
import { addLineBreaks, capitalize, sortPhotos } from "./util.tsx";
import { AddPhotosModal } from "./AddPhotosModal.tsx";
import { EditRollModal } from "./EditRollModal.tsx";

export function PhotoThumbnail(props: { photo: Photo; href: string }) {
	const mutation = useModifyPhoto(() => props.photo.id);

	return (
		<div style={{ display: isAuthed ? "" : "contents", position: "relative" }}>
			<a href={props.href}>
				<img src={photoUrlForId(props.photo.id, true)} alt={props.photo.desc} />
			</a>
			{isAuthed && (
				<div
					style={{
						position: "absolute",
						top: 0,
						left: 0,
						background: "rgba(0,0,0,70%)",
						padding: ".125rem",
						"padding-bottom": ".25rem",
						"line-height": 1,
						"border-bottom-right-radius": ".5rem",
						filter: props.photo.fave ? "" : "grayscale()",
						cursor: "pointer",
						"user-select": "none",
					}}
					onclick={() => mutation.mutate({ fave: !props.photo.fave })}
				>
					⭐️
				</div>
			)}
		</div>
	);
}

export function PhotoGrid(props: { roll?: number; category?: string; faves?: boolean }) {
	const photos = useRollOrCategoryPhotos(
		() => !props.roll,
		() => (props.roll || props.category)!, // if this is undefined we hebben een serieus probleem
	);

	const urlAddon = props.roll ? `&roll=${props.roll}` : `&cat=${props.category}`;

	return (
		<div>
			{photos.isPending ? (
				"Loading photos..."
			) : (
				<div class="photo-listing-grid">
					{sortPhotos(photos.data!)
						.filter((p) => !props.faves || p.fave)
						.map((p) => (
							<PhotoThumbnail photo={p} href={`/photo/photo?p=${p.id}${urlAddon}`} />
						))}
				</div>
			)}
		</div>
	);
}

export function PhotoGridsWithFaves(props: { roll?: number; category?: string }) {
	const listingQuery = useRollOrCategoryPhotos(
		() => !props.roll,
		() => (props.roll || props.category)!, // see above comment
	);
	const areAnyFaves = createMemo(() => !!listingQuery.data?.find((p) => p.fave));

	return (
		<>
			{areAnyFaves() && (
				<>
					<h3>Picks</h3>
					<PhotoGrid roll={props.roll} category={props.category} faves />
					<h3>All Photos</h3>
				</>
			)}

			<PhotoGrid roll={props.roll} category={props.category} />
		</>
	);
}

export function PhotoListingPage(props: { roll?: number; category?: string }) {
	const roll = useRollById(() => props.roll);
	const [addModalOpen, setAddModalOpen] = createSignal(false);
	const [editModalOpen, setEditModalOpen] = createSignal(false);

	return (
		<div>
			<h2>{props.roll ? (roll()?.name ?? "...") : `Category: ${capitalize(props.category ?? "")}`}</h2>

			{roll() && <p class="photo-date">Added {roll()!.dateadded}</p>}
			{roll()?.desc && <p>{addLineBreaks(roll()?.desc!)}</p>}

			{isAuthed && props.roll && (
				<>
					<button onclick={() => setAddModalOpen(true)}>Add Photos to Roll</button>
					<button onclick={() => setEditModalOpen(true)}>Edit data</button>
				</>
			)}

			{roll() && (
				<>
					<AddPhotosModal isOpen={addModalOpen()} onClose={() => setAddModalOpen(false)} roll={props.roll!} />
					<EditRollModal isOpen={editModalOpen()} onClose={() => setEditModalOpen(false)} roll={roll()!} />
				</>
			)}

			<PhotoGridsWithFaves roll={props.roll} category={props.category} />
		</div>
	);
}

export function ByRollWrapper() {
	const rollId = Number(new URLSearchParams(location.search).get("roll"));

	return <TanstackProvider>{isNaN(rollId) ? "Missing roll id" : <PhotoListingPage roll={rollId} />}</TanstackProvider>;
}

export function ByCategoryWrapper() {
	const category = new URLSearchParams(location.search).get("cat");

	return (
		<TanstackProvider>{!category ? "Missing category" : <PhotoListingPage category={category} />}</TanstackProvider>
	);
}
