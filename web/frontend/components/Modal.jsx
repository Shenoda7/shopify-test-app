import {Modal, TitleBar, useAppBridge} from '@shopify/app-bridge-react';

export function Modal({message, title, primaryButton, secondaryButton}) {
    const shopify = useAppBridge();

    return (
        <>
            <button onClick={() => shopify.modal.show('my-modal')}>Open Modal</button>
            <Modal id="my-modal">
                <p>{message}</p>
                <TitleBar title={title}>
                    <button variant="primary">{primaryButton}</button>
                    <button onClick={() => shopify.modal.hide('my-modal')}>{secondaryButton}</button>
                </TitleBar>
            </Modal>
        </>
    );
}
