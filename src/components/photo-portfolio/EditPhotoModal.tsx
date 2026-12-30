import { type Photo, useDeletePhoto, useModifyPhoto } from "./data.tsx";
import { type Accessor, createEffect, createMemo, createSignal, on, onMount, untrack } from "solid-js";

function EditBoxRow(props: { starting: string; key: string; id: number; resetSignal: Accessor<unknown> }) {
	const [current, setCurrent] = createSignal(props.starting);

	let startingSavedBlur = props.starting;
	function blur() {
		// stop unnecessary submits
		if (current() === startingSavedBlur) return;

		modifyMutation.mutate({ [props.key]: current() });
		startingSavedBlur = current();
	}

	createEffect(() => {
		props.resetSignal();
		untrack(() => blur());

		setCurrent(untrack(() => props.starting));
		startingSavedBlur = untrack(current);
	});

	const modifyMutation = useModifyPhoto(() => props.id);

	return (
		<div class="photo-sans photo-edit-row">
			{props.key} <input type="text" value={current()} onchange={(e) => setCurrent(e.target.value)} onblur={blur} />
		</div>
	);
}

function EditBoxOverridesRow(props: { photo: Photo; key: string }) {
	const [current, setCurrent] = createSignal(JSON.parse(props.photo.overrides)[props.key] ?? "");

	let startingSavedBlur = current();
	function blur() {
		// stop unnecessary submits
		if (current() === startingSavedBlur) return;

		const newOverrides = JSON.parse(props.photo.overrides);
		if (current()) newOverrides[props.key] = current();
		else delete newOverrides[props.key];

		modifyMutation.mutate({ overrides: JSON.stringify(newOverrides) });
		startingSavedBlur = current();
	}

	// when id changes, reset.
	const photoId = createMemo(() => props.photo.id);
	createEffect(() => {
		photoId();
		untrack(() => blur());

		setCurrent(untrack(() => JSON.parse(props.photo.overrides)[props.key] ?? ""));
		startingSavedBlur = untrack(current);
	});

	const modifyMutation = useModifyPhoto(photoId);

	return (
		<div class="photo-sans photo-edit-row">
			{props.key} <input type="text" value={current()} onchange={(e) => setCurrent(e.target.value)} onblur={blur} />
		</div>
	);
}

function EditCheckboxRow(props: { starting: boolean; key: string; id: number; resetSignal: Accessor<unknown> }) {
	const [current, setCurrent] = createSignal(props.starting);

	createEffect(() => {
		props.resetSignal();
		setCurrent(untrack(() => props.starting));
	});

	const modifyMutation = useModifyPhoto(() => props.id);

	return (
		<div class="photo-sans photo-edit-row">
			{props.key}{" "}
			<input
				type="checkbox"
				checked={current()}
				onchange={(e) => {
					setCurrent(e.target.checked);
					modifyMutation.mutate({ [props.key]: e.target.checked });
				}}
			/>
		</div>
	);
}

export function EditPhotoModal(props: {
	isOpen: boolean;
	onClose: () => void;
	photo: Photo;
	goNext: () => void;
	goPrev: () => void;
}) {
	let modalEl: HTMLDialogElement = null!; // ref

	onMount(() => {
		modalEl.onclose = () => props.onClose();

		createEffect(() => {
			if (props.isOpen) modalEl.showModal();
			else modalEl.close();
		});
	});

	const deleteMutation = useDeletePhoto(() => props.photo.id);

	// just used to reset all the boxes on navigate
	// jank tho
	const [resetSignal, triggerReset] = createSignal(props.photo.id, { equals: false });
	createEffect(() => triggerReset(props.photo.id));

	return (
		/* this keydown interceptor is now just a convenience thing for <input>s, not required to prevent desyncs */
		<dialog ref={modalEl} onkeydown={(ev) => ev.stopImmediatePropagation()}>
			<button onclick={props.onClose}>Close</button>
			<button onclick={() => props.goPrev()}>&lt;</button>
			<button onclick={() => props.goNext()}>&gt;</button>
			<EditBoxRow resetSignal={resetSignal} starting={props.photo.datetaken ?? ""} key="taken" id={props.photo.id} />
			<EditBoxRow resetSignal={resetSignal} starting={props.photo.name} key="name" id={props.photo.id} />
			<EditBoxRow resetSignal={resetSignal} starting={props.photo.desc} key="desc" id={props.photo.id} />
			<EditBoxRow resetSignal={resetSignal} starting={props.photo.categories} key="categories" id={props.photo.id} />
			<EditBoxRow
				resetSignal={resetSignal}
				starting={props.photo.film_stock ?? ""}
				key="film_stock"
				id={props.photo.id}
			/>
			<EditCheckboxRow resetSignal={resetSignal} starting={props.photo.fave} key="fave" id={props.photo.id} />

			<span class="photo-sans">Overrides:</span>
			<div style="margin-left: 1.5rem">
				<EditBoxOverridesRow photo={props.photo} key="make" />
				<EditBoxOverridesRow photo={props.photo} key="cameraModelName" />
				<EditBoxOverridesRow photo={props.photo} key="lensID" />
				<EditBoxOverridesRow photo={props.photo} key="apertureSetting" />
				<EditBoxOverridesRow photo={props.photo} key="focalLength" />
				<EditBoxOverridesRow photo={props.photo} key="iso" />
			</div>

			<button style="margin-top: 1rem" onclick={() => deleteMutation.mutate()}>
				Delete photo
			</button>
		</dialog>
	);
}
